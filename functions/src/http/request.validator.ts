import { check } from 'express-validator';

export class RequestValidator {

  static invite = [
    check('email').exists().isEmail()
  ]

}
