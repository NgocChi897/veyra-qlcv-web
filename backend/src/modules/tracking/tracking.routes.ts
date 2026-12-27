import { VaiTroHeThong } from '@prisma/client';
import { Router } from 'express';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import { idempotencyGuard } from '../../middlewares/idempotency';
import { validateBody } from '../../middlewares/validateSchema';
import * as ctrl from './tracking.controller';
import {
  createCommentSchema,
  reportIssueSchema,
  reviewTaskSchema,
  updateProgressSchema
} from './tracking.schema';

export const trackingRouter = Router();

trackingRouter.use(authJwt);

const INTERNAL_ROLES = [
  VaiTroHeThong.ADMIN,
  VaiTroHeThong.LANH_DAO,
  VaiTroHeThong.DIEU_PHOI,
  VaiTroHeThong.THUC_THI
];

trackingRouter.get('/progress/:maCongViec', rbacGuard(INTERNAL_ROLES), ctrl.getProgressHistory);
trackingRouter.post('/progress', rbacGuard(INTERNAL_ROLES), idempotencyGuard, validateBody(updateProgressSchema), ctrl.updateProgress);
trackingRouter.post(
  '/review/:maCongViec',
  rbacGuard(INTERNAL_ROLES),
  validateBody(reviewTaskSchema),
  ctrl.reviewTask
);
trackingRouter.post('/issues', rbacGuard(INTERNAL_ROLES), idempotencyGuard, validateBody(reportIssueSchema), ctrl.reportIssue);
trackingRouter.get('/comments/:maCongViec', rbacGuard(INTERNAL_ROLES), ctrl.getComments);
trackingRouter.post('/comments', rbacGuard(INTERNAL_ROLES), validateBody(createCommentSchema), ctrl.postComment);
trackingRouter.delete('/comments/:id', rbacGuard(INTERNAL_ROLES), ctrl.removeComment);
trackingRouter.patch('/comments/:id/pin', rbacGuard(INTERNAL_ROLES), ctrl.pinComment);
trackingRouter.patch('/comments/:id/ack', rbacGuard(INTERNAL_ROLES), ctrl.ackComment);
