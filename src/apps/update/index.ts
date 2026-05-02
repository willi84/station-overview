import { updateNetex } from './netex/netex.js';

const main = async (): Promise<void> => {
  const result = await updateNetex();
  const status = result.skipped ? 'skipped' : 'updated';

  console.log(
    JSON.stringify(
      {
        status,
        updatedOn: result.updatedOn,
        xmlPath: result.xmlPath,
        jsonPath: result.jsonPath,
      },
      null,
      2,
    ),
  );
};

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(message);
  process.exitCode = 1;
});
