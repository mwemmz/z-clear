import { beforeEach, describe, expect, it } from 'vitest';
import { entryPointFor } from './app/case-copy';
import { resetSampleWorkspace, sampleApi, sampleUser } from './simulation';
import { roadCorridorForPlaces } from './visuals/road-corridors';

describe('sample shipment data', () => {
  beforeEach(() => {
    resetSampleWorkspace();
  });

  it('includes additional synthetic Zambian cases only in the sample workspace', async () => {
    const user = sampleUser('client_viewer');
    const shipments = await sampleApi.listShipments('client_viewer', user.id);
    const addedShipments = shipments.filter((shipment) =>
      ['ZCLR-2042', 'ZCLR-2043', 'ZCLR-2044', 'ZCLR-2045', 'ZCLR-2046'].includes(
        shipment.reference,
      ),
    );

    expect(shipments).toHaveLength(8);
    expect(addedShipments).toHaveLength(5);
    expect(
      addedShipments.every((shipment) => shipment.clientContact?.endsWith('@sample.invalid')),
    ).toBe(true);
    expect(shipments.some((shipment) => shipment.reference === 'ZCLR-2041')).toBe(true);
    expect(
      shipments.every((shipment) => {
        const entryPoint = entryPointFor(shipment.consignment);
        return (
          entryPoint !== null &&
          shipment.destination !== null &&
          roadCorridorForPlaces(entryPoint, shipment.destination) !== null
        );
      }),
    ).toBe(true);
  });
});
