export abstract class BaseReport {
  public abstract type: string;
  protected dateColumns: string[] = ['date']; // Allowed date columns. The first is default.
}

export abstract class LifetimeReport extends BaseReport {
  protected abstract groupKeys: string[];
}

export abstract class DateInvariantReport extends BaseReport {
}

