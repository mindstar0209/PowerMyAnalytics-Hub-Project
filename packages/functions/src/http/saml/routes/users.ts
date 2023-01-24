import * as express from 'express';
var router = express.Router();

/* GET users listing. */
router.get('/', function (req: Express.Request, res: {send: (arg0: string) => void}) {
  res.send('respond with a resource');
});

export default router;
