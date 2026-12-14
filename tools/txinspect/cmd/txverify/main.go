// txverify checks that an approved Amino transaction was signed by its
// expected gnokey account for the supplied chain, account and sequence.
package main

import (
	"bytes"
	"flag"
	"fmt"
	"io"
	"os"

	_ "github.com/gnolang/gno/gno.land/pkg/sdk/vm"
	"github.com/gnolang/gno/tm2/pkg/amino"
	"github.com/gnolang/gno/tm2/pkg/crypto"
	"github.com/gnolang/gno/tm2/pkg/crypto/secp256k1"
	_ "github.com/gnolang/gno/tm2/pkg/sdk/bank"
	"github.com/gnolang/gno/tm2/pkg/std"
)

func readTx(path string) (std.Tx, error) {
	var tx std.Tx
	f, err := os.Open(path)
	if err != nil {
		return tx, err
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, 1048577))
	if err != nil {
		return tx, err
	}
	if len(data) > 1048576 {
		return tx, fmt.Errorf("transaction exceeds size limit")
	}
	err = amino.UnmarshalJSON(data, &tx)
	return tx, err
}

func run() error {
	chain := flag.String("chain", "", "expected chain ID")
	account := flag.Uint64("account", 0, "expected account number")
	sequence := flag.Uint64("sequence", 0, "expected account sequence")
	signer := flag.String("signer", "", "expected signer address")
	flag.Parse()
	supplied := map[string]bool{}
	flag.Visit(func(f *flag.Flag) { supplied[f.Name] = true })
	if *chain == "" || !supplied["account"] || !supplied["sequence"] || flag.NArg() != 2 {
		return fmt.Errorf("usage: txverify -chain ID -account N -sequence N -signer ADDRESS approved.json signed.json")
	}
	address, err := crypto.AddressFromBech32(*signer)
	if err != nil || address.IsZero() {
		return fmt.Errorf("invalid expected signer")
	}
	approved, err := readTx(flag.Arg(0))
	if err != nil {
		return err
	}
	actual, err := readTx(flag.Arg(1))
	if err != nil {
		return err
	}
	if len(approved.Signatures) != 0 || len(actual.Signatures) != 1 || len(actual.Msgs) == 0 {
		return fmt.Errorf("expected unsigned approval and one signed transaction")
	}
	for _, msg := range actual.Msgs {
		if msg == nil {
			return fmt.Errorf("missing message")
		}
		if err := msg.ValidateBasic(); err != nil {
			return err
		}
	}
	if err := actual.ValidateBasic(); err != nil {
		return err
	}
	signers := actual.GetSigners()
	sig := actual.Signatures[0]
	publicKey, ok := sig.PubKey.(secp256k1.PubKeySecp256k1)
	if !ok || !sig.SessionAddr.IsZero() || len(signers) != 1 || signers[0] != address || publicKey.Address() != address {
		return fmt.Errorf("expected direct signature from the specified gnokey account")
	}
	expectedDoc := approved.SignDoc(*chain, *account, *sequence)
	actualDoc := actual.SignDoc(*chain, *account, *sequence)
	a, err := std.GetSignaturePayload(expectedDoc)
	if err != nil {
		return err
	}
	b, err := std.GetSignaturePayload(actualDoc)
	if err != nil {
		return err
	}
	if !bytes.Equal(a, b) {
		return fmt.Errorf("signed messages, fees, or memo differ from approval")
	}
	rendering, err := std.VerifySignaturePayload(publicKey, actualDoc, sig.Signature)
	if err != nil {
		return err
	}
	if rendering == std.PayloadRenderingNone {
		return fmt.Errorf("invalid signature for supplied chain, account and sequence")
	}
	fmt.Println("Verified direct signature and approved transaction fields. Inclusion and execution require chain evidence.")
	return nil
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
