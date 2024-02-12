# Telemetry.ts

The `Telemetry.ts` class is responsible for managing telemetry and metrics in the application. It provides methods for creating meters, counters, histograms, and other instruments to track and measure various aspects of the application's performance.

For more information about OpenTelemetry, you can visit the [OpenTelemetry website](https://opentelemetry.io/).

To learn about using OpenTelemetry with Google Cloud Platform, you can refer to the [Google Cloud OpenTelemetry documentation](https://google-cloud-opentelemetry.readthedocs.io/en/latest/examples/cloud_monitoring/README.html).

## Usage

To use the `Telemetry.ts` class, follow these steps:

1. Import the `Telemetry` class from the appropriate module:

   ```typescript
   import {Telemetry} from 'path/to/Telemetry';
   ```

2. Create a meter using the `getOrCreateMeter` method:

   ```typescript
   const meter = Telemetry.getOrCreateMeter({
     name: 'playground',
     // ... other configuration options
   });
   ```

3. Create instruments such as counters, histograms, or up-down counters using the meter's methods:

   ```typescript
   const counter = meter.createCounter('tasks_per_type');
   const histogram = meter.createHistogram('time_in_queue');
   const upDownCounter = meter.createUpDownCounter('tasker_pending_tasks');
   ```

4. Record measurements using the created instruments:

   ```typescript
   counter.add(50, {key: taskType});
   histogram.record((end - start) / 1000, {task_type: taskType});
   upDownCounter.add(1);
   ```

5. Done! You have successfully used the `Telemetry.ts` class to track and measure metrics in your application.

Please note that the above example is based on the provided code snippet and may require additional configuration or modifications based on your specific use case.

```
  return new Promise(async resolve => {

    const meter = Telemetry.getOrCreateMeter({
      name: 'playground',
      // views: [
      //   new View({
      //     name: 'time_in_queue_view',
      //     description: 'Counts the number of pending tasks',
      //     instrumentType: InstrumentType.HISTOGRAM,
      //     instrumentName: 'time_in_queue',
      //     // instrumentSelector: new InstrumentSelector({
      //     //   // Be specific: match by instrument type and name
      //     //   instrumentType: InstrumentType.HISTOGRAM,
      //     //   name: 'specific_instrument_name'
      //     // }),
      //     aggregation: new ExplicitBucketHistogramAggregation([
      //       0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 50, 100, 500, 1000, 2000, 5000, 10000,
      //     ]),
      //   }),
      // ],
    });

    // Create a meter
    // const meter = meterProvider.getMeter('metrics-sample');

    const upDown = meter.createUpDownCounter('tasker_pending_tasks');
    const timeInQueue = meter.createHistogram('time_in_queue');
    // Create a counter instrument
    const counter = meter.createCounter('tasks_per_type');
    meter.createCounter;
    // Record a measurement
    // for (let i = 0; i < 500; i++) {
    let i = 0;
    let activeTasks = 0;
    let factor = 1;
    let nextFactorChange = Math.floor(Math.random() * 100);
    while (true) {
      const taskType = ['notAConnecot', 'notAnExport', 'notFacebook', 'notGoogleAds'][Math.floor(Math.random() * 4)];
      let taskNumber = i;
      activeTasks++;
      console.log('recording task', i++, 'active tasks', activeTasks, 'type', taskType, 'factor', factor);
      upDown.add(1);
      let start = Date.now();
      if (i % nextFactorChange == 0) {
        nextFactorChange = Math.floor(Math.random() * 100) + 100;
        factor += Math.random() * 2 - 1;
        factor = Math.max(0.1, factor);
        console.log('changing factor to', factor);
      }
      const timeOutTime = Math.random() * Math.random() * 60000 * factor;

      setTimeout(() => {
        activeTasks--;
        console.log('recording ending task #', taskNumber, 'active tasks', activeTasks);
        upDown.add(-1);
        let end = Date.now();
        timeInQueue.record((end - start) / 1000, {
          task_type: taskType,
        });
      }, timeOutTime);
      counter.add(50, {key: taskType});
      await new Promise(resolve => setTimeout(resolve, Math.random() * 60 * factor));
    }

    // Wait for the metric to be exported
    // new Promise(resolve => {
    //   setTimeout(resolve, 11_000);
    // });
    console.log('done');
  });
```

### the code above can be used to generate this dashboard

![Screenshot](screenshot.png)
