export class Events {
  private pastEvents: Set<string> = new Set<string>();

  // TODO make this interface a shared lock
  isUnique(eventId: string) {
    console.log('Verifying uniqueness of', eventId);
    if (this.pastEvents.has(eventId)) {
      return false;
    }

    this.pastEvents.add(eventId);
    return true;
  }
}

export const events = new Events();
