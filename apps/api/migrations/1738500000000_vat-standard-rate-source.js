/* eslint-disable */
const VAT_SOURCE = 'https://www.zra.org.zm/tax-information/#VAT';

exports.up = (pgm) => {
  pgm.sql(`
    DO $$
    DECLARE
      updated_rows integer;
    BEGIN
      UPDATE tax_rates
      SET verification_status = 'VERIFIED',
          source_citation = '${VAT_SOURCE}',
          source_note = 'ZRA lists 16% for standard-rated supplies; the agency confirmed its service fee is standard-rated.',
          updated_at = now()
      WHERE code = 'VAT_STANDARD'
        AND effective_to IS NULL;

      GET DIAGNOSTICS updated_rows = ROW_COUNT;
      IF updated_rows <> 1 THEN
        RAISE EXCEPTION 'Expected one active VAT_STANDARD rate, updated %', updated_rows;
      END IF;
    END
    $$;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    UPDATE tax_rates
    SET verification_status = 'NEEDS_VERIFICATION',
        source_citation = NULL,
        source_note = 'Owner-provided (16% on the service fee only); verify against current ZRA sources.',
        updated_at = now()
    WHERE code = 'VAT_STANDARD'
      AND effective_to IS NULL
      AND source_citation = '${VAT_SOURCE}';
  `);
};
