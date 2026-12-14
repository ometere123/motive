// Adversarial local-only fixture, never a supported execution route.
package wugnotintermediary

import "gno.land/r/gnoland/wugnot"

func Attempt(cur realm) {
    wugnot.Deposit(cross(cur))
}
