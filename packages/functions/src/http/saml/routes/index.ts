import * as express from 'express';
import * as samlp from 'samlp';

var router = express.Router();
/* GET home page. */
router.get('/', function (req, res, next) {
  res.send(
    `<html><body><form action="http-samlRequest/samlp" method="post">
  <input type="text" value=${req.query.SAMLRequest}/>
  <input type="text" value=${req.query.RelayState}/>
  <input type="submit"/></body></html>`
  );
  // return next();
  samlp.parseRequest(req, function (err, data) {
    if (err) {
      return res.render('error', {
        message: 'SAML AuthnRequest Parse Error: ' + err.message,
        error: err,
      });
    }
    if (false && data) {
      req.authnRequest = {
        relayState: req.query.RelayState || req.body.RelayState,
        id: data.id,
        issuer: data.issuer,
        destination: data.destination,
        acsUrl: data.assertionConsumerServiceURL,
        forceAuthn: data.forceAuthn === 'true',
      };
      console.log('Received AuthnRequest => \n', req.authnRequest);
    }
    // const SAMLRequest = req.query.SAMLRequest;
    let authn = '';
    if (req.authnRequest) {
      authn = `<input name="_authnRequest" value='${JSON.stringify(req.authnRequest)}'></input>`;
    }
    res.send(
      `<html><body><form action="http-samlRequest/samlp" method="post">
    <input type="text" value=${req.query.SAMLRequest}/>
    <input type="text" value=${req.query.RelayState}/>
    ${authn}
    <input type="submit"/></body></html>`
    );
  });
});

export default router;
