import { Injectable } from '@nestjs/common';
import { Timestamp } from 'firebase-admin/firestore';
import { DynoReportsService, type DynoReport } from '../dyno-reports/dyno-reports.service';
import { FirebaseService } from '../firebase/firebase.service';
import { OrdersService, type Order } from '../orders/orders.service';

export interface Overview {
  orders: { pendente: number; aprovado: number; recusado: number };
  /** Próximos agendamentos (pendentes ou aprovados), mais cedo primeiro. */
  upcoming: Order[];
  /** Últimos testes do dinamômetro. */
  recentReports: DynoReport[];
  dynoTests: number;
  /** Só para admin. */
  pendingUsers: number | null;
}

@Injectable()
export class StatsService {
  constructor(private readonly firebase: FirebaseService) {}

  async overview(isAdmin: boolean): Promise<Overview> {
    const db = this.firebase.db;
    const orders = db.collection('ordens_de_servico');
    const count = async (status: string) =>
      (await orders.where('status', '==', status).count().get()).data().count;

    const [pendente, aprovado, recusado, upcomingSnap, reportsSnap, dynoTests, pendingUsers] =
      await Promise.all([
        count('pendente'),
        count('aprovado'),
        count('recusado'),
        orders
          .where('dataAgendamento', '>=', Timestamp.now())
          .orderBy('dataAgendamento')
          .limit(12)
          .get(),
        db.collection('dyno_reports').orderBy('testedAt', 'desc').limit(5).get(),
        db.collection('dyno_reports').count().get().then((s) => s.data().count),
        isAdmin
          ? db
              .collection('users')
              .where('status', '==', 'pendente')
              .count()
              .get()
              .then((s) => s.data().count)
          : Promise.resolve(null),
      ]);

    return {
      orders: { pendente, aprovado, recusado },
      upcoming: upcomingSnap.docs
        .map((doc) => OrdersService.toOrder(doc))
        .filter((order) => order.status !== 'recusado')
        .slice(0, 6),
      recentReports: reportsSnap.docs.map((doc) => DynoReportsService.toReport(doc)),
      dynoTests,
      pendingUsers,
    };
  }
}
