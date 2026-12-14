// txdraft creates a single unsigned MsgAddPackage for offline inspection.
// It never signs or broadcasts and does not establish release readiness.
package main

import (
	"flag"
	"fmt"
	"os"
	"strings"

	"github.com/gnolang/gno/gno.land/pkg/sdk/vm"
	gno "github.com/gnolang/gno/gnovm/pkg/gnolang"
	"github.com/gnolang/gno/tm2/pkg/amino"
	"github.com/gnolang/gno/tm2/pkg/crypto"
	"github.com/gnolang/gno/tm2/pkg/std"
)

func run() error {
	owner := flag.String("owner", "", "package creator address")
	path := flag.String("pkgpath", "", "address-owned realm package path")
	dir := flag.String("pkgdir", "", "package source directory")
	gas := flag.Int64("gas-wanted", 0, "gas limit")
	feeText := flag.String("gas-fee", "", "fee in ugnot")
	depositText := flag.String("max-deposit", "", "maximum storage deposit in ugnot")
	flag.Parse()
	if flag.NArg() != 0 {
		return fmt.Errorf("unexpected arguments")
	}
	addr, err := crypto.AddressFromBech32(*owner)
	if err != nil || addr.IsZero() || addr.String() != *owner {
		return fmt.Errorf("invalid creator")
	}
	if !strings.HasPrefix(*path, "gno.land/r/"+*owner+"/") || strings.Contains(*path, "..") || *dir == "" {
		return fmt.Errorf("package must be in creator's realm namespace")
	}
	if *gas <= 0 {
		return fmt.Errorf("positive gas limit required")
	}
	fee, err := std.ParseCoin(*feeText)
	if err != nil || fee.Denom != "ugnot" || fee.Amount <= 0 {
		return fmt.Errorf("positive ugnot fee required")
	}
	deposit, err := std.ParseCoins(*depositText)
	if err != nil || len(deposit) != 1 || deposit[0].Denom != "ugnot" || deposit[0].Amount <= 0 {
		return fmt.Errorf("positive ugnot maximum deposit required")
	}
	pkg, err := gno.ReadMemPackage(*dir, *path, gno.MPUserAll)
	if err != nil {
		return err
	}
	if pkg.IsEmpty() {
		return fmt.Errorf("empty package")
	}
	msg := vm.MsgAddPackage{Creator: addr, Package: pkg, MaxDeposit: deposit}
	if err := msg.ValidateBasic(); err != nil {
		return err
	}
	tx := std.Tx{Msgs: []std.Msg{msg}, Fee: std.NewFee(*gas, fee)}
	out, err := amino.MarshalJSON(tx)
	if err != nil {
		return err
	}
	fmt.Fprintln(os.Stderr, "UNREVIEWED DRAFT ONLY: no chain binding, simulation, source approval, signature or broadcast")
	fmt.Println(string(out))
	return nil
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
