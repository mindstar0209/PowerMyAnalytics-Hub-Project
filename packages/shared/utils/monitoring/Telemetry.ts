import {MeterProvider, PeriodicExportingMetricReader, View} from '@opentelemetry/sdk-metrics';
import {Resource} from '@opentelemetry/resources';
import {MetricExporter} from '@google-cloud/opentelemetry-cloud-monitoring-exporter';
import {GcpDetectorSync} from '@google-cloud/opentelemetry-resource-util';
export {InstrumentType, View, Aggregation} from '@opentelemetry/sdk-metrics';
export {Meter, MetricOptions, MetricAttributes, Histogram, Counter} from '@opentelemetry/api';
export interface PMAMeterOptions {
  resource?: Resource;
  executionId?: string;
  name: string;
  views?: View[];
  exportIntervalMillis?: number;
  version?: string;
}

function getCallerFileName() {
  // Create an Error and capture the stack trace
  const err = new Error();
  const stack = err.stack;

  // Split the stack trace into individual lines
  const stackLines = stack?.split('\n');

  // The first line is the Error message, the second line is this function,
  // so the caller would be on the third line or beyond depending on the context
  // Adjust the index as needed based on how your stack trace is structured
  const callerIndex = 3; // This might need adjustment

  // Extract the file name from the stack line
  // This regex is simplistic and might need adjustment for complex cases
  const callerLine = stackLines?.[callerIndex] ?? '';
  const regex = /\s*at (?:new )?(?:[^()\s]+ \(?)?([^:\s]+):(\d+):(\d+)/;
  const match = regex.exec(callerLine);
  // console.log('callerline: ', callerLine);
  // Return the extracted file name or an indication that it couldn't be determined
  return match ? match[1] : callerLine ?? 'Could not determine caller file';
}
//
export class Telemetry {
  static getOrCreateMeter(options: PMAMeterOptions) {
    const exporter = new MetricExporter();
    const resource =
      options.resource ||
      new Resource({
        'service.name': process.env.FUNCTION_NAME ?? process.env.K_SERVICE ?? getCallerFileName() ?? 'unknown',
        'service.namespace':
          process.env.FUNCTION_TARGET ?? process.env.GCP_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT ?? 'unknown',
        'service.instance.id': options.executionId ?? process.pid,
      }).merge(new GcpDetectorSync().detect());

    // console.log('in Telemetry, getOrCreateMeter', resource);
    const meterProvider = new MeterProvider({
      // Create a resource. Fill the `service.*` attributes in with real values for your service.
      // if you want to override the default monitored resource.
      // GcpDetectorSync will add in resource information about the current environment if you are
      // running on GCP. These resource attributes will be translated to a specific GCP monitored
      // resource if running on GCP. Otherwise, metrics will be sent with monitored resource
      // `generic_task`.
      resource,
      readers: [
        new PeriodicExportingMetricReader({
          // By default, export metrics every 30 seconds. 5 seconds is the smallest sample period allowed by
          // Cloud Monitoring.
          exportIntervalMillis: options.exportIntervalMillis ?? 60_000,
          exporter,
        }),
      ],
      views: options.views ?? [],
    });
    console.log('in Telemetry, getOrCreateMeter', meterProvider);
    const meter = meterProvider.getMeter(options.name, options.version ?? '0.0.1');

    return {
      meter,
      exporter,
      meterProvider,
      shutdown: async () => {
        await exporter.forceFlush();
        await exporter.shutdown();
        await meterProvider.shutdown();
      },
    };
  }
}
