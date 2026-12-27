import { VaiTroHeThong } from '@prisma/client';
import { Router } from 'express';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import { idempotencyGuard } from '../../middlewares/idempotency';
import { validateBody } from '../../middlewares/validateSchema';
import * as ctrl from './assignments.controller';
import { assignTaskSchema, respondAssignmentSchema, transferAssignmentSchema } from './assignments.schema';

export const assignmentsRouter = Router();

assignmentsRouter.use(authJwt);

assignmentsRouter.get(
  '/availability',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.checkAvailability
);
assignmentsRouter.get(
  '/',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  ctrl.list
);
assignmentsRouter.post(
  '/',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  idempotencyGuard,
  validateBody(assignTaskSchema),
  ctrl.assign
);
assignmentsRouter.patch(
  '/:id/respond',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  validateBody(respondAssignmentSchema),
  ctrl.respond
);
assignmentsRouter.post(
  '/:id/transfer',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  validateBody(transferAssignmentSchema),
  ctrl.transfer
);
assignmentsRouter.patch(
  '/:id/revoke',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.revoke
);
