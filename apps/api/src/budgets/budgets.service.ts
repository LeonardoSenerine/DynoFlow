import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocumentData, DocumentSnapshot } from 'firebase-admin/firestore';
import { toNumber, toText } from '../common/firestore';
import { FirebaseService } from '../firebase/firebase.service';

const COLLECTION = 'budgets';

export type BudgetStatus = 'awaitingValues' | 'waitingClient' | 'approved';

export interface Budget {
  id: string;
  client: string;
  vehicle: string;
  service: string;
  labor: number;
  status: BudgetStatus;
}

function toStatus(value: unknown): BudgetStatus {
  return value === 'approved' || value === 'waitingClient'
    ? value
    : 'awaitingValues';
}

@Injectable()
export class BudgetsService {
  constructor(private readonly firebase: FirebaseService) {}

  private get collection() {
    return this.firebase.db.collection(COLLECTION);
  }

  static toBudget(doc: DocumentSnapshot<DocumentData>): Budget {
    const data = doc.data() ?? {};
    return {
      id: doc.id,
      client: toText(data.client, 'Não informado'),
      vehicle: toText(data.vehicle, 'Não informado'),
      service: toText(data.service, 'Não informado'),
      labor: toNumber(data.labor),
      status: toStatus(data.status),
    };
  }

  async list(): Promise<Budget[]> {
    const snapshot = await this.collection.get();
    return snapshot.docs.map((doc) => BudgetsService.toBudget(doc));
  }

  /** Envia o orçamento para o cliente aprovar. */
  async send(id: string): Promise<Budget> {
    const ref = this.collection.doc(id);
    await this.firebase.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new NotFoundException('Orçamento não encontrado.');
      if (toStatus(doc.get('status')) !== 'awaitingValues') {
        throw new ConflictException('Este orçamento já foi enviado.');
      }
      tx.update(ref, { status: 'waitingClient' });
    });
    return BudgetsService.toBudget(await ref.get());
  }
}
