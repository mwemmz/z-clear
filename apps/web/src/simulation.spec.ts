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

  it('lets an importer rate the agent once, only after delivery', async () => {
    const user = sampleUser('client_viewer');
    const shipments = await sampleApi.listShipments('client_viewer', user.id);
    const appointed = shipments.find((item) => item.assignedAgentId && item.stage !== 'delivered');
    expect(appointed).toBeDefined();
    const early = await sampleApi.getCaseAgentRating('client_viewer', user.id, appointed!.id);
    expect(early.canRate).toBe(false);
    expect(early.reason).toMatch(/delivered/);
    expect(() =>
      sampleApi.rateAgent('client_viewer', user.id, appointed!.id, { rating: 5, comment: '' }),
    ).toThrow();

    const done = shipments.find((item) => item.assignedAgentId && item.stage === 'delivered');
    if (!done) return;
    const saved = await sampleApi.rateAgent('client_viewer', user.id, done.id, {
      rating: 4,
      comment: 'Quick',
    });
    expect(saved.rating?.rating).toBe(4);
    expect(() =>
      sampleApi.rateAgent('client_viewer', user.id, done.id, { rating: 5, comment: '' }),
    ).toThrow(/already/);
  });
});
