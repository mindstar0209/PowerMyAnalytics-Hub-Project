import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export function isSubObject(sub: Dictionary, obj: Dictionary) {
  let is = true;
  Object.keys(sub).forEach((k) => {
    if (String(sub[k]) !== String(obj[k])) {
      is = false;
    }
  });
  return is;
}
