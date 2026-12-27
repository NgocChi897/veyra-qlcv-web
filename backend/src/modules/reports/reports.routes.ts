import { VaiTroHeThong } from '@prisma/client';
import { Router } from 'express';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import * as ctrl from './reports.controller';

export const reportsRouter = Router();

reportsRouter.use(authJwt);

reportsRouter.get(
  '/dashboard',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  ctrl.getDashboard
);
reportsRouter.get(
  '/audit-logs',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO]),
  ctrl.getAuditLogs
);
reportsRouter.get(
  '/export-csv',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.exportCsv
);
