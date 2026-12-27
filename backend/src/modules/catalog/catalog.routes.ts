import { Router } from 'express';
import { VaiTroHeThong } from '@prisma/client';
import { authJwt, rbacGuard } from '../../middlewares/authJwt';
import { validateBody } from '../../middlewares/validateSchema';
import * as ctrl from './catalog.controller';
import {
  createDepartmentSchema,
  createScheduleSchema,
  createUserAdminSchema,
  createWorkGroupSchema,
  createWorkTypeSchema,
  updateConfigSchema,
  updateRoleLabelsSchema,
  updateUserRoleSchema
} from './catalog.schema';

export const catalogRouter = Router();

catalogRouter.use(authJwt);

// UC05b: Quản lý tài khoản & phân quyền (Admin)
catalogRouter.get('/users', rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.LANH_DAO, VaiTroHeThong.DIEU_PHOI]), ctrl.getUsers);
catalogRouter.post('/users', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(createUserAdminSchema), ctrl.createUser);
catalogRouter.patch('/users/:id', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(updateUserRoleSchema), ctrl.updateUser);

// UC06 & UC07: Danh mục & Cấu hình
catalogRouter.get('/metadata', ctrl.getMetadata);
catalogRouter.get('/role-labels', ctrl.getRoleLabels);
catalogRouter.put('/role-labels', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(updateRoleLabelsSchema), ctrl.updateRoleLabels);
catalogRouter.post('/departments', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(createDepartmentSchema), ctrl.createDepartment);
catalogRouter.post('/work-groups', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(createWorkGroupSchema), ctrl.createWorkGroup);
catalogRouter.post('/work-types', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(createWorkTypeSchema), ctrl.createWorkType);
catalogRouter.delete('/work-types/:id', rbacGuard([VaiTroHeThong.ADMIN]), ctrl.deleteWorkType);
catalogRouter.patch('/configs/:code', rbacGuard([VaiTroHeThong.ADMIN]), validateBody(updateConfigSchema), ctrl.updateConfig);

// UC08 & UC-02.1: Lịch làm việc & Ngày nghỉ
catalogRouter.get('/schedules', ctrl.getSchedules);
catalogRouter.post('/schedules', rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]), validateBody(createScheduleSchema), ctrl.createSchedule);
catalogRouter.delete('/schedules/:id', rbacGuard([VaiTroHeThong.ADMIN, VaiTroHeThong.DIEU_PHOI, VaiTroHeThong.THUC_THI]), ctrl.removeSchedule);