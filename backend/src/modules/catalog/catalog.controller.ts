import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import * as catalogService from './catalog.service';

export async function getUsers(_req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.listUsers());
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.createUserByAdmin(req.user!.ma_nguoi_dung, req.body), 201);
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    return sendSuccess(res, await catalogService.updateUserRole(req.user!.ma_nguoi_dung, id, req.body));
  } catch (err) {
    next(err);
  }
}

export async function getMetadata(_req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.listDepartmentsAndWorkTypes());
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.createDepartment(req.user!.ma_nguoi_dung, req.body), 201);
  } catch (err) {
    next(err);
  }
}

export async function createWorkGroup(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.createWorkGroup(req.user!.ma_nguoi_dung, req.body), 201);
  } catch (err) {
    next(err);
  }
}

export async function createWorkType(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.createWorkType(req.user!.ma_nguoi_dung, req.body), 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteWorkType(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.deleteWorkType(req.user!.ma_nguoi_dung, String(req.params.id)));
  } catch (err) {
    next(err);
  }
}

export async function updateConfig(req: Request, res: Response, next: NextFunction) {
  try {
    const code = String(req.params.code);
    return sendSuccess(res, await catalogService.updateConfigValue(req.user!.ma_nguoi_dung, code, req.body.gia_tri));
  } catch (err) {
    next(err);
  }
}

export async function createSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.createSchedule(req.user!, req.body), 201);
  } catch (err) {
    next(err);
  }
}

export async function getSchedules(_req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.listSchedules());
  } catch (err) {
    next(err);
  }
}

export async function removeSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.deleteSchedule(req.user!, String(req.params.id)));
  } catch (err) {
    next(err);
  }
}

export async function getRoleLabels(_req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.getRoleLabels());
  } catch (err) {
    next(err);
  }
}

export async function updateRoleLabels(req: Request, res: Response, next: NextFunction) {
  try {
    return sendSuccess(res, await catalogService.updateRoleLabels(req.user!.ma_nguoi_dung, req.body));
  } catch (err) {
    next(err);
  }
}