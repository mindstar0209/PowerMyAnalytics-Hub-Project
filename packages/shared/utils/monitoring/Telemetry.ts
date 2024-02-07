import {MeterProvider, PeriodicExportingMetricReader, View} from '@opentelemetry/sdk-metrics';
import {Resource} from '@opentelemetry/resources';
import {MetricExporter} from '@google-cloud/opentelemetry-cloud-monitoring-exporter';
import {GcpDetectorSync} from '@google-cloud/opentelemetry-resource-util';
export {InstrumentType, View, Aggregation} from '@opentelemetry/sdk-metrics';
export interface PMAMeterOptions {
  resource?: Resource;
  executionId?: string;
  name: string;
  views?: View[];
}

export class Telemetry {
  static getOrCreateMeter(options: PMAMeterOptions) {
    const resource =
      options.resource ||
      new Resource({
        'service.name': process.env.FUNCTION_NAME || process.env.K_SERVICE || __filename,
        'service.namespace': process.env.GCP_PROJECT || process.env.GOOGLE_CLOUD_PROJECT,
        'service.instance.id':
          options.executionId || process.env.FUNCTION_TARGET || process.env.K_REVISION || process.pid,
      }).merge(new GcpDetectorSync().detect());

    const meterProvider = new MeterProvider({
      // Create a resource. Fill the `service.*` attributes in with real values for your service.
      // GcpDetectorSync will add in resource information about the current environment if you are
      // running on GCP. These resource attributes will be translated to a specific GCP monitored
      // resource if running on GCP. Otherwise, metrics will be sent with monitored resource
      // `generic_task`.
      resource,
      readers: [
        new PeriodicExportingMetricReader({
          // Export metrics every 10 seconds. 5 seconds is the smallest sample period allowed by
          // Cloud Monitoring.
          exportIntervalMillis: 10_000,
          exporter: new MetricExporter(),
        }),
      ],
    });

    return meterProvider.getMeter(options.name, '0.0.1');
  }
}
