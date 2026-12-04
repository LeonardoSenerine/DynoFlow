import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  DocumentData,
  DocumentSnapshot,
  FieldValue,
} from 'firebase-admin/firestore';
import { normalizeRole, normalizeStatus } from '../auth/roles';
import { byDate, toIso, toText } from '../common/firestore';
import { isValidPlate, normalizePlate } from '../common/plate';
import { FirebaseService } from '../firebase/firebase.service';
import type { UserProfile } from './user.types';
import type { RegisterDto, ReviewUserDto } from './users.dto';

const COLLECTION = 'users';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly firebase: FirebaseService) {}

  private get collection() {
    return this.firebase.db.collection(COLLECTION);
  }

  static toProfile(doc: DocumentSnapshot<DocumentData>): UserProfile {
    const data = doc.data() ?? {};
    return {
      uid: doc.id,
      email: toText(data.email),
      displayName: toText(data.display_name ?? data.name, 'Sem nome'),
      phoneNumber: toText(data.phone_number),
      role: normalizeRole(data.role),
      status: normalizeStatus(data.status),
      vehiclePlate: data.vehicle_plate ? toText(data.vehicle_plate) : null,
      createdAt: toIso(data.created_time),
    };
  }

  async findById(uid: string): Promise<UserProfile | null> {
    const doc = await this.collection.doc(uid).get();
    return doc.exists ? UsersService.toProfile(doc) : null;
  }

  /**
   * Cria a conta no Firebase Auth e a ficha em users/{uid} com status
   * "pendente". Se a ficha falhar, a conta é apagada para não sobrar lixo.
   */
  async register(dto: RegisterDto): Promise<UserProfile> {
    let vehiclePlate: string | undefined;
    if (dto.role === 'cliente') {
      if (!dto.vehiclePlate || !isValidPlate(dto.vehiclePlate)) {
        throw new BadRequestException('Informe uma placa válida.');
      }
      vehiclePlate = normalizePlate(dto.vehiclePlate);
    }

    let uid: string;
    try {
      const created = await this.firebase.auth.createUser({
        email: dto.email,
        password: dto.password,
        displayName: dto.displayName,
      });
      uid = created.uid;
    } catch (error) {
      throw this.mapAuthError(error);
    }

    const data: Record<string, unknown> = {
      uid,
      email: dto.email,
      display_name: dto.displayName,
      phone_number: dto.phoneNumber,
      role: dto.role,
      status: 'pendente',
      created_time: FieldValue.serverTimestamp(),
    };
    if (vehiclePlate) data.vehicle_plate = vehiclePlate;

    try {
      await this.collection.doc(uid).set(data);
    } catch (error) {
      this.logger.error(`Falha ao gravar a ficha de ${uid}`, error as Error);
      await this.firebase.auth.deleteUser(uid).catch(() => undefined);
      throw new InternalServerErrorException(
        'Não foi possível concluir o cadastro. Tente novamente.',
      );
    }

    const saved = await this.findById(uid);
    if (!saved) {
      throw new InternalServerErrorException('Cadastro não encontrado.');
    }
    return saved;
  }

  async listPending(): Promise<UserProfile[]> {
    const snapshot = await this.collection
      .where('status', '==', 'pendente')
      .get();
    // Mais antigos primeiro.
    return snapshot.docs
      .map((doc) => UsersService.toProfile(doc))
      .sort(byDate((user) => user.createdAt));
  }

  async countPending(): Promise<number> {
    const snapshot = await this.collection
      .where('status', '==', 'pendente')
      .count()
      .get();
    return snapshot.data().count;
  }

  async review(
    uid: string,
    dto: ReviewUserDto,
    reviewerUid: string,
  ): Promise<UserProfile> {
    const ref = this.collection.doc(uid);

    await this.firebase.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) {
        throw new NotFoundException('Cadastro não encontrado.');
      }
      if (normalizeStatus(doc.get('status')) !== 'pendente') {
        throw new ConflictException('Este cadastro já foi analisado.');
      }

      const approve = dto.decision === 'aprovar';
      const update: Record<string, unknown> = {
        status: approve ? 'liberado' : 'recusado',
        reviewed_by: reviewerUid,
      };
      if (approve) {
        // O admin só libera como cliente ou funcionário.
        update.role =
          dto.role ??
          (normalizeRole(doc.get('role')) === 'operador'
            ? 'operador'
            : 'cliente');
        update.approved_at = FieldValue.serverTimestamp();
      } else {
        update.rejected_at = FieldValue.serverTimestamp();
      }
      tx.update(ref, update);
    });

    const updated = await this.findById(uid);
    if (!updated) throw new NotFoundException('Cadastro não encontrado.');
    return updated;
  }

  private mapAuthError(error: unknown) {
    const code = (error as { code?: string })?.code ?? '';
    switch (code) {
      case 'auth/email-already-exists':
        return new ConflictException('Este e-mail já está cadastrado.');
      case 'auth/invalid-password':
        return new BadRequestException(
          'Senha fraca. Use pelo menos 6 caracteres.',
        );
      case 'auth/invalid-email':
        return new BadRequestException('E-mail inválido.');
      default:
        this.logger.error('Falha ao criar a conta', error as Error);
        return new InternalServerErrorException(
          'Não foi possível cadastrar. Tente novamente.',
        );
    }
  }
}
