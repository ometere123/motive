// Proof-of-concept only: fixture imports and paths must not be deployed as a production guard.
package guard

import (
    "chain/banker"
    "chain/runtime"
    "gno.land/r/motivefixture/counter"
)

// CheckCounter fails the transaction unless the independent realm's current
// value equals expected. Its position in the transaction is chosen by the signer.
func CheckCounter(cur realm, expected int64) {
    runtime.AssertOriginCall()
    if counter.Value() != expected { panic("counter assertion failed") }
}

func CheckNativeAtLeast(cur realm, owner address, minimum int64) {
    runtime.AssertOriginCall()
    if minimum < 0 { panic("negative minimum") }
    if banker.NewReadonlyBanker().GetCoin(owner, "ugnot") < minimum { panic("native balance assertion failed") }
}
