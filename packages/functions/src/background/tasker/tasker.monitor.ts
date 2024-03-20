import {Telemetry} from '../../../../shared/utils/monitoring/Telemetry';
import {Resource} from '@opentelemetry/resources';
import {ExplicitBucketHistogramAggregation, InstrumentType, View} from '@opentelemetry/sdk-metrics';
import {Meter, Histogram, Counter} from '@opentelemetry/api';

export class TaskerMonitor {
  public taskerMetric!: Meter;

  // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
  public timeInQueueCounter!: Histogram; // = this.taskerMetric.createHistogram('tasker_time_in_queue_s', {

  // record how many tasks are enqueued and dequeued per second (to show a chart of these values over time,
  // and to alert if there are too many tasks enqueued or dequeued per second)
  public taskerEnqueudTasksCounter!: Counter;
  public taskerDequeudTasksCounter!: Counter;

  // enqueu and dequeue tasks from the run queue
  public taskerRunEnqueudTasksCounter!: Counter;
  public taskerRunDequeudTasksCounter!: Counter;

  // record how much time a job is waiting in the system, from the time it was created until it was processed
  public jobTimeSinceCreationCounter!: Histogram;

  // record how many jobs are pending (started, but didn't finish yet) at any given time
  public pendingJobsUpDownCounter!: Counter;

  // record how many tasks starts to run per second
  public runPerSecondCounter!: Counter;

  // record how much time a task is running
  public runTimeCounter!: Histogram;

  // record how many tasks are added to the queue from the failed queue
  public addRunFromFailedCounter!: Counter;

  constructor() {
    const {meter} = TaskerMonitor.createOrGetMeter(5 * 60000);
    this.taskerMetric = meter;

    // record how many tasks are added to the queue from the failed queue
    this.addRunFromFailedCounter = this.taskerMetric.createCounter('tasker_add_run_from_failed_counter');

    // record an histogram of time in queue, so we'll be able to see average time in queue, and 95th percentile, etc of time in queue
    this.timeInQueueCounter = this.taskerMetric.createHistogram('tasker_time_in_queue_m', {
      unit: 'm',
    });

    // record how many tasks are enqueued and dequeued per second
    this.taskerEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_enqueud_tasks');
    this.taskerDequeudTasksCounter = this.taskerMetric.createCounter('tasker_dequeud_tasks');

    // record how many tasks are enqueued and dequeued per second from the run queue
    this.taskerRunEnqueudTasksCounter = this.taskerMetric.createCounter('tasker_run_enqueud_tasks');
    this.taskerRunDequeudTasksCounter = this.taskerMetric.createCounter('tasker_run_dequeud_tasks');

    // record how much time a job is waiting in the system, from the time it was created until it was processed
    this.jobTimeSinceCreationCounter = this.taskerMetric.createHistogram('tasker_job_total_lifetime_s', {
      unit: 's',
    });
    // record how many jobs are pending (not finished) at any given time
    this.pendingJobsUpDownCounter = this.taskerMetric.createUpDownCounter('tasker_pending_jobs');

    // record how many tasks starts to run per second
    this.runPerSecondCounter = this.taskerMetric.createCounter('tasker_run_per_second_counter');

    // record how much time a task is running
    this.runTimeCounter = this.taskerMetric.createHistogram('tasker_run_time_s', {
      unit: 's',
    });
  }
  // Creates or retrieves a meter with custom configurations for enhanced metric tracking
  static createOrGetMeter(exportFrequency: number) {
    const buckets = [0];

    for (let i = 0; i < 19; i++) {
      buckets.push(0.1 * 2 ** i);
    }

    return Telemetry.getOrCreateMeter({
      resource: new Resource({
        'service.name': 'tasker',
        'service.namespace': 'v3', //+ Math.random().toFixed(1),
        'service.instance.id': process.pid,
      }),
      name: 'tasker-meter',
      version: '0.1.0',
      exportIntervalMillis: exportFrequency,
      views: [
        new View({
          name: 'tasker_time_in_queue_m_view_3',
          description: 'Counts the number of pending tasks',
          instrumentType: InstrumentType.HISTOGRAM,
          instrumentName: 'tasker_time_in_queue_s',
          instrumentUnit: 'm',
          aggregation: new ExplicitBucketHistogramAggregation(buckets, true),
        }),
        new View({
          name: 'tasker_time_in_run_queue_m_view',
          description: 'Counts the number of pending tasks',
          instrumentType: InstrumentType.HISTOGRAM,
          instrumentName: 'tasker_time_in_run_queue_s',
          instrumentUnit: 'm',
          aggregation: new ExplicitBucketHistogramAggregation(buckets, true),
        }),
      ],
    });
  }
}
