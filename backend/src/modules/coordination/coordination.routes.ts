import { VaiTroHeThong } from '@prisma/client';
import { Router } from 'express';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import { idempotencyGuard } from '../../middlewares/idempotency';
import { validateBody } from '../../middlewares/validateSchema';
import * as ctrl from './coordination.controller';
import { closeIssueSchema, executeCoordinationSchema } from './coordination.schema';

export const coordinationRouter = Router();

coordinationRouter.use(authJwt);

coordinationRouter.get(
  '/issues',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  ctrl.listIssues
);
coordinationRouter.post(
  '/execute',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  idempotencyGuard,
  validateBody(executeCoordinationSchema),
  ctrl.execute
);
coordinationRouter.patch(
  '/:id/close',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  validateBody(closeIssueSchema),
  ctrl.closeIssue
);
coordinationRouter.post(
  '/scan',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.scanSla
);
