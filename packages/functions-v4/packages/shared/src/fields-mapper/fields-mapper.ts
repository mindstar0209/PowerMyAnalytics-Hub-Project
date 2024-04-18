import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

export class FieldsMapper {
  private readonly reverseDictionary: Dictionary<string> = {};

  constructor(private readonly dictionary: Dictionary<string>) {
    Object.entries(this.dictionary).forEach(([k, v]) => (this.reverseDictionary[v] = k)); // build reverse dictionary
  }

  // translate reverse fields to dictionary fields
  translate(fields: string[]): string[] {
    return fields.map(f => this.dictionary[f] || f);
  }

  private buildDatum(datum: Dictionary): Dictionary {
    const fixed: Dictionary = {};
    Object.keys(datum).forEach(key => {
      fixed[this.reverseDictionary[key] || key] = datum[key]; // if key don't exists in the dictionary (for new fields) - use key
    });

    return fixed;
  }

  // build data with reverse fields
  buildData(data: any[]) {
    return data.map(datum => this.buildDatum(datum));
  }

  buildGenerator(generator: AsyncGenerator<Dictionary>) {
    return mapAsyncGenerator(generator, datum => this.buildDatum(datum));
  }
}
