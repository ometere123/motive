// txinspect reproduces a Gno transaction hash from Amino JSON. It does not
// check signature validity, chain identity, inclusion, execution or outcome.
package main

import (
	"bytes"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strings"

	_ "github.com/gnolang/gno/gno.land/pkg/sdk/vm"
	"github.com/gnolang/gno/tm2/pkg/amino"
	bfttypes "github.com/gnolang/gno/tm2/pkg/bft/types"
	_ "github.com/gnolang/gno/tm2/pkg/sdk/bank"
	"github.com/gnolang/gno/tm2/pkg/std"
)

func run(args []string) error {
	binary := len(args) == 2 && args[0] == "--decode-base64"
	if !binary && len(args) != 1 {
		return fmt.Errorf("usage: txinspect <signed-amino-json-file> | --decode-base64 <file>")
	}
	filename := args[0]
	if binary {
		filename = args[1]
	}
	f, err := os.Open(filename)
	if err != nil {
		return err
	}
	defer f.Close()
	raw, err := io.ReadAll(io.LimitReader(f, 1048577))
	if err != nil {
		return err
	}
	if len(raw) > 1048576 {
		return fmt.Errorf("transaction file exceeds limit")
	}
	var tx std.Tx
	if binary {
		raw, err = base64.StdEncoding.Strict().DecodeString(strings.TrimSpace(string(raw)))
		if err != nil {
			return fmt.Errorf("invalid base64: %w", err)
		}
		if err = amino.Unmarshal(raw, &tx); err != nil {
			return fmt.Errorf("decode amino bytes: %w", err)
		}
	} else if err = amino.UnmarshalJSON(raw, &tx); err != nil {
		return fmt.Errorf("decode amino JSON: %w", err)
	}
	if len(tx.Msgs) == 0 || len(tx.Signatures) == 0 {
		return fmt.Errorf("transaction must contain messages and signatures")
	}
	encoded, err := amino.Marshal(tx)
	if err != nil {
		return fmt.Errorf("encode amino: %w", err)
	}
	if binary && !bytes.Equal(raw, encoded) {
		return fmt.Errorf("non-canonical amino encoding")
	}
	hash := bfttypes.Tx(encoded).Hash()
	if binary {
		value, err := amino.MarshalJSON(tx)
		if err != nil {
			return fmt.Errorf("encode JSON: %w", err)
		}
		result := struct {
			Hash        string          `json:"hashBase64"`
			Transaction json.RawMessage `json:"transaction"`
			Limitation  string          `json:"limitation"`
		}{base64.StdEncoding.EncodeToString(hash), value, "Decoded bytes only; signature, network, inclusion and outcome are not verified."}
		return json.NewEncoder(os.Stdout).Encode(result)
	}
	fmt.Printf("hash_base64=%s\nhash_hex=%s\nmessages=%d\n", base64.StdEncoding.EncodeToString(hash), hex.EncodeToString(hash), len(tx.Msgs))
	fmt.Println("NOT VERIFIED: signature, network, inclusion, execution and outcome")
	return nil
}
func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
