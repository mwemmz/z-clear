/* eslint-disable */
exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE tax_rates
      ADD COLUMN source_citation text;
    ALTER TABLE invoices
      ADD COLUMN vat_source_citation text;

    COMMENT ON COLUMN tax_rates.source_citation IS
      'Citation for the configured VAT rate; a rate remains unverified until reviewed.';
    COMMENT ON COLUMN invoices.vat_source_citation IS
      'Source citation snapshotted with the invoice VAT configuration.';
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    ALTER TABLE invoices DROP COLUMN IF EXISTS vat_source_citation;
    ALTER TABLE tax_rates DROP COLUMN IF EXISTS source_citation;
  `);
};
