import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

@Injectable()
export class PollEventService {
  private readonly streams = new Map<string, Subject<MessageEvent>>();

  stream(pollId: string): Observable<MessageEvent> {
    const subject = this.getOrCreateSubject(pollId).asObservable();

    return new Observable<MessageEvent>((subscriber) => {
      const subscription = subject.subscribe(subscriber);

      return () => {
        subscription.unsubscribe();

        // TODO verificar como saber se o subject possui alguém observando
        this.streams.delete(pollId);
      };
    });
  }

  emit(pollId: string, type: string): void {
    const stream = this.getOrCreateSubject(pollId);

    stream.next({ type, data: { pollId } });
  }

  private getOrCreateSubject(pollId: string) {
    let stream = this.streams.get(pollId);

    if (!stream) {
      stream = new Subject<MessageEvent>();
      this.streams.set(pollId, stream);
    }

    return stream;
  }
}
