import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export class FieldsMapper {
  private readonly reverseDictionary: Dictionary<string> = {};

  constructor(private readonly dictionary: Dictionary<string>) {
    Object.entries(this.dictionary).forEach(([k, v]) => (this.reverseDictionary[v] = k)); // build reverse dictionary
  }

  // translate reverse fields to dictionary fields
  translate(fields: string[]): string[] {
    return fields.map(f => this.dictionary[f] || f);
  }

  // build data with reverse fields
  buildData(data: any[]) {
    return data.map(datum => {
      const fixed: Dictionary = {};
      Object.keys(datum).forEach(key => {
        fixed[this.reverseDictionary[key] || key] = datum[key]; // if key don't exists in the dictionary (for new fields) - use key
      });

      return fixed;
    });
  }
}
