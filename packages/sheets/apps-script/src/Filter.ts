// A legacy report filter includes OR excludes data matching ANY/ALL OF the filter conditions
export interface ReportFilterLegacy {
  behaviorIncludeExclude: 'include' | 'exclude';
  behaviorAndOr: 'and' | 'or';
  conditions: ReportFilterCondition[];
}

// A new report filter is comprised of one or more ReportFilterConditionGroups each of which includes or excludes data matching ALL OF the group's conditions.
// When a filter has multiple 'include' ReportFilterConditionGroups, the groups are effectively OR-ed together, meaning data is included if the conditions are met
// for ANY OF the 'include' groups.
// When a filter has multiple 'exclude' ReportFilterConditionGroups, the groups are effectively OR-ed together, meaning data is excluded if the conditions are met
// for ANY OF the 'exclude' groups.
export interface ReportFilter {
  conditionGroups: ReportFilterConditionGroup[];
}

export interface ReportFilterConditionGroup {
  groupId?: string;
  includeExclude: 'include' | 'exclude';
  conditions: ReportFilterCondition[]; // Simplified conditions used when applying filtering
  conditionsEditing?: ReportFilterConditionEdit[]; // Full conditions used when editing or saving to database
}

// Filter conditions have a simple form (used in functions) and a full form (used in the UI for editing and stored in the database)
export interface ReportFilterCondition {
  field: string;
  type?: string;
  operator:
    | 'equal'
    | 'startsWith'
    | 'contains'
    | 'isWhiteSpace'
    | 'regexMatch'
    | 'regexMatchSensitive'
    | 'in'
    | 'exclude'
    | '='
    | '>'
    | '>='
    | '<'
    | '<=';
  value: any;
}

export interface ReportFilterConditionEdit {
  conditionId: string;
  field: FilterField;
  operator: string; // ['equal', 'startsWith', 'contains', 'isWhiteSpace', 'regexMatch, 'regexMatchSensitive', 'in'] for TEXT type and ['=', '>', '>=', '<', '<='] for OTHER types
  value: any;
}

export interface FilterField {
  type: string; // Same values as schema.semanticType: 'NUMBER' | 'TEXT' | 'CURRENCY' | 'PERCENT' | 'YEAR_MONTH_DAY'
  name: string;
  label: string;
  description: string;
}
