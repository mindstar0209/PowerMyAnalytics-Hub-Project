```
gcloud compute networks list
```

```
gcloud compute routers create pma-static-router \
--network=default \
--region=us-central1
```

```
gcloud compute addresses create pma-static-ip --region=us-central1
```

```
gcloud compute routers nats create pma-static-nat \
--router=pma-static-router \
--region=us-central1 \
--nat-all-subnet-ip-ranges \
--nat-external-ip-pool=pma-static-ip
```

```
gcloud services enable vpcaccess.googleapis.com
```

```
gcloud compute networks vpc-access connectors create pma-static-connector \
--network default \
--region us-central1 \
--range 10.8.0.0/28
```

### Verify Ready

```
gcloud compute networks vpc-access connectors describe pma-static-connector \
--region us-central1
```
