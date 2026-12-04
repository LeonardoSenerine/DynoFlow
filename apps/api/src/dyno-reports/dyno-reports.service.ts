import { Injectable } from '@nestjs/common';
import {
  DocumentData,
  DocumentSnapshot,
  FieldValue,
} from 'firebase-admin/firestore';
import { byDate, toIso, toNumber, toText } from '../common/firestore';
import { FirebaseService } from '../firebase/firebase.service';
import type { CreateDynoReportDto } from './dyno-reports.dto';

const COLLECTION = 'dyno_reports';

export interface DynoReport {
  id: string;
  vehicle: string;
  plate: string;
  maxPower: number;
  maxTorque: number;
  peakRpm: number;
  fileName: string | null;
  testedAt: string | null;
  testedBy: string;
}

@Injectable()
export class DynoReportsService {
  constructor(private readonly firebase: FirebaseService) {}

  private get collection() {
    return this.firebase.db.collection(COLLECTION);
  }

  static toReport(doc: DocumentSnapshot<DocumentData>): DynoReport {
    const data = doc.data() ?? {};
    return {
      id: doc.id,
      vehicle: toText(data.vehicle, 'Veículo não identificado'),
      plate: toText(data.plate, 'Não informada'),
      maxPower: toNumber(data.maxPower),
      maxTorque: toNumber(data.maxTorque),
      peakRpm: toNumber(data.peakRpm),
      fileName: data.fileName ? toText(data.fileName) : null,
      testedAt: toIso(data.testedAt),
      testedBy: toText(data.testedBy),
    };
  }

  async create(dto: CreateDynoReportDto, uid: string): Promise<DynoReport> {
    const ref = await this.collection.add({
      vehicle: dto.vehicle || 'Veículo não identificado',
      plate: dto.plate ? dto.plate.toUpperCase() : 'Não informada',
      maxPower: dto.maxPower,
      maxTorque: dto.maxTorque,
      peakRpm: dto.peakRpm,
      fileName: dto.fileName ?? null,
      testedBy: uid,
      testedAt: FieldValue.serverTimestamp(),
    });
    return DynoReportsService.toReport(await ref.get());
  }

  /** Mais recentes primeiro. */
  async list(): Promise<DynoReport[]> {
    const snapshot = await this.collection.get();
    return snapshot.docs
      .map((doc) => DynoReportsService.toReport(doc))
      .sort(byDate((report) => report.testedAt, true));
  }
}
