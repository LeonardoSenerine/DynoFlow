import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DocumentData,
  DocumentSnapshot,
  FieldValue,
  Timestamp,
} from 'firebase-admin/firestore';
import { byDate, toIso, toNumber, toText } from '../common/firestore';
import { normalizePlate } from '../common/plate';
import { FirebaseService } from '../firebase/firebase.service';
import { computeBudget } from './budget-math';
import type {
  CreateOrderDto,
  OrderStatus,
  SaveBudgetDto,
} from './orders.dto';

const COLLECTION = 'ordens_de_servico';

export interface Piece {
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

export interface Order {
  id: string;
  uid: string;
  nomeCliente: string;
  modeloCarro: string;
  placa: string;
  tipoCombustivel: string;
  servicoExecutar: string;
  status: OrderStatus;
  dataAgendamento: string | null;
  criadoEm: string | null;
  valorPecas: number;
  valorMaoDeObra: number;
  pecasUtilizadas: Piece[];
}

function toStatus(value: unknown): OrderStatus {
  return value === 'aprovado' || value === 'recusado' ? value : 'pendente';
}

@Injectable()
export class OrdersService {
  constructor(private readonly firebase: FirebaseService) {}

  private get collection() {
    return this.firebase.db.collection(COLLECTION);
  }

  static toOrder(doc: DocumentSnapshot<DocumentData>): Order {
    const data = doc.data() ?? {};
    const pieces = Array.isArray(data.pecasUtilizadas)
      ? data.pecasUtilizadas
      : [];
    return {
      id: doc.id,
      uid: toText(data.uid),
      nomeCliente: toText(data.nomeCliente, 'Cliente'),
      modeloCarro: toText(data.modeloCarro),
      placa: toText(data.placa),
      tipoCombustivel: toText(data.tipoCombustivel),
      servicoExecutar: toText(data.servicoExecutar),
      status: toStatus(data.status),
      dataAgendamento: toIso(data.dataAgendamento),
      criadoEm: toIso(data.criadoEm),
      valorPecas: toNumber(data.valorPecas),
      valorMaoDeObra: toNumber(data.valorMaoDeObra),
      pecasUtilizadas: pieces
        .filter((piece): piece is Record<string, unknown> =>
          Boolean(piece && typeof piece === 'object'),
        )
        .map((piece) => ({
          descricao: toText(piece.descricao),
          quantidade: toNumber(piece.quantidade, 1),
          valorUnitario: toNumber(piece.valorUnitario),
        })),
    };
  }

  async create(uid: string, dto: CreateOrderDto): Promise<Order> {
    const scheduled = new Date(dto.dataAgendamento);
    // Uma margem pequena para relógios levemente diferentes.
    if (scheduled.getTime() < Date.now() - 5 * 60 * 1000) {
      throw new BadRequestException(
        'Escolha uma data e horário que ainda não passaram.',
      );
    }

    const ref = await this.collection.add({
      uid,
      nomeCliente: dto.nomeCliente,
      modeloCarro: dto.modeloCarro,
      placa: normalizePlate(dto.placa),
      servicoExecutar: dto.servicoExecutar,
      tipoCombustivel: dto.tipoCombustivel,
      valorPecas: 0,
      valorMaoDeObra: 0,
      status: 'pendente',
      dataAgendamento: Timestamp.fromDate(scheduled),
      criadoEm: FieldValue.serverTimestamp(),
    });
    return OrdersService.toOrder(await ref.get());
  }

  async list(status?: OrderStatus): Promise<Order[]> {
    const query = status
      ? this.collection.where('status', '==', status)
      : this.collection;
    const snapshot = await query.get();
    return snapshot.docs
      .map((doc) => OrdersService.toOrder(doc))
      .sort(byDate((order) => order.dataAgendamento));
  }

  async listByOwner(uid: string): Promise<Order[]> {
    const snapshot = await this.collection.where('uid', '==', uid).get();
    return snapshot.docs
      .map((doc) => OrdersService.toOrder(doc))
      .sort(byDate((order) => order.dataAgendamento, true));
  }

  async findOne(id: string): Promise<Order> {
    const doc = await this.collection.doc(id).get();
    if (!doc.exists) throw new NotFoundException('Ordem não encontrada.');
    return OrdersService.toOrder(doc);
  }

  async updateStatus(
    id: string,
    status: 'aprovado' | 'recusado',
    reviewerUid: string,
  ): Promise<Order> {
    const ref = this.collection.doc(id);
    await this.firebase.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new NotFoundException('Ordem não encontrada.');
      if (toStatus(doc.get('status')) !== 'pendente') {
        throw new ConflictException('Este agendamento já foi analisado.');
      }
      tx.update(ref, {
        status,
        reviewed_by: reviewerUid,
        reviewed_at: FieldValue.serverTimestamp(),
      });
    });
    return this.findOne(id);
  }

  async saveBudget(id: string, dto: SaveBudgetDto): Promise<Order> {
    const pieces = dto.pecasUtilizadas.map((piece) => ({
      descricao: piece.descricao,
      quantidade: piece.quantidade,
      valorUnitario: piece.valorUnitario,
    }));

    let budget: ReturnType<typeof computeBudget>;
    try {
      budget = computeBudget(pieces, dto.valorMaoDeObra);
    } catch {
      throw new BadRequestException(
        'A soma dos valores do orçamento está fora do limite.',
      );
    }

    const ref = this.collection.doc(id);
    const doc = await ref.get();
    if (!doc.exists) throw new NotFoundException('Ordem não encontrada.');

    await ref.update({
      pecasUtilizadas: pieces,
      valorPecas: budget.valorPecas,
      valorMaoDeObra: budget.valorMaoDeObra,
    });
    return this.findOne(id);
  }
}
