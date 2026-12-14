# Approval proposal for the first Onyx package

Submit only the outcomes guard to `onyx-1` from `g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y`. The unsigned document contains one package upload, no attached coins, 25,000,000 gas wanted, a 0.2 GNOT fee and a 5 GNOT storage ceiling. SHA-256 is `bf0f3b760694142e1a4f3b21d0f11f895f384fc1b5e7c41a093534adf7ecaa1f`. The corrected manifest lists the package and file digests.

Public Onyx parameter queries returned policy `inert`, an empty inert submission charge and a storage price of 100 ugnot per byte. Under those observed settings the proposed fee plus storage ceiling is 5.2 GNOT. Refresh the three settings before signing and stop if any differ. The observed consensus gas ceiling was 3 billion. The exact owner-path local activation used about 11.49 million gas and 1.0278 GNOT in storage. The proposed limits provide margins over those local results. Actual Onyx gas, acceptance and activation cost remain unknown. An unsigned simulation returned NoSignaturesError.

After explicit approval, refresh Onyx status and the account number and sequence. Check the digest, copy the unsigned file to a separate signed filename, then use pinned gnokey:

```sh
gnokey sign -chainid onyx-1 -account-number "$MOTIVE_ACCOUNT" -account-sequence "$MOTIVE_SEQUENCE" -tx-path outcomes.signed.json g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y
gnokey broadcast -dry-run -remote https://rpc.latest.testnets.gno.land:443 outcomes.signed.json
```

The signed document can authorize broadcast. Keep it private until you intend to submit it. Verify the signed document with txverify against the original unsigned file and freshly obtained signing parameters. Proceed to ordinary gnokey broadcast on the same endpoint only after successful simulation and a fresh parameter check. If submission times out, look up the transaction hash and account sequence before retrying. Verify GPAS and query active package functions and source after submission. Evaluate the Dokimi guard and registry separately once the first package result is known.
