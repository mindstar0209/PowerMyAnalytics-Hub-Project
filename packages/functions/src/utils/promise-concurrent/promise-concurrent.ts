type PromiseMaker = () => Promise<any>;

// Results is out of order
export async function concurrentPromises(maxConcurrent: number, promiseMakers: PromiseMaker[]) {
  const total = promiseMakers.length;
  let didReject = false;
  const results = [];

  return new Promise<void>((resolve, reject) => {
    const runPromise = () => {
      if (didReject) {
        return;
      }

      if (promiseMakers.length === 0) {
        if (results.length === total) {
          resolve();
        }
      } else {
        const promise = (promiseMakers.pop() as PromiseMaker)();
        promise
          .then(r => {
            results.push(r);
            runPromise();
          })
          .catch(e => {
            didReject = true;
            reject(e);
          });
      }
    };
    for (let i = 0; i < maxConcurrent; i++) {
      runPromise();
    }
  });
}
