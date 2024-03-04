import {onWriteAccount} from './account/account.on-write';

module.exports = {
  account: {
    onWriteV4: onWriteAccount,
  },
};
