import { VaiTroHeThong } from '@prisma/client';
import { Router } from 'express';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import { idempotencyGuard } from '../../middlewares/idempotency';
import { validateBody } from '../../middlewares/validateSchema';
import * as ctrl from './planning.controller';
import { createDependencySchema, createProjectSchema, createTaskSchema, updateProjectSchema } from './planning.schema';

export const planningRouter = Router();

planningRouter.use(authJwt);

planningRouter.get(
  '/projects',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  ctrl.getProjects
);
planningRouter.post(
  '/projects',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  idempotencyGuard,
  validateBody(createProjectSchema),
  ctrl.createProject
);
planningRouter.patch(
  '/projects/:id',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  validateBody(updateProjectSchema),
  ctrl.updateProject
);
planningRouter.delete(
  '/projects/:id',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.deleteProject
);

planningRouter.get(
  '/tasks',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]),
  ctrl.getTasks
);
planningRouter.post(
  '/tasks',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  idempotencyGuard,
  validateBody(createTaskSchema),
  ctrl.createTask
);
planningRouter.delete(
  '/tasks/:id',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  ctrl.deleteTask
);

planningRouter.post(
  '/dependencies',
  rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]),
  validateBody(createDependencySchema),
  ctrl.createDependency
);
