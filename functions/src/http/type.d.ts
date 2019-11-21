declare namespace Express {
  export interface Request {
    authToken: any
    authId: any;
  }
  export interface Response {
    authToken: any
  }
}


// import { Request, Response, NextFunction } from 'express';
//
// interface CustomRequest extends Request {
//   user: any
//   authToken: any
// }
//
// export type RequestParamHandler = (req: CustomRequest, res: Response, next: NextFunction, value: any, name: string) => any;
