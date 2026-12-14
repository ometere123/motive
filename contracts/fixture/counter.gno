// Local proof fixture only. This is not an independent ecosystem application.
package counter

import (
    "chain/runtime"
    "strconv"
)

var count int64

func Increment(cur realm) {
    runtime.AssertOriginCall()
    count++
}

func Value() int64 { return count }
func Render(_ string) string { return strconv.FormatInt(count, 10) }
