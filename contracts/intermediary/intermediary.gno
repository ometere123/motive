// Local-only adversarial fixture. Never used as an integration.
package intermediary

import "gno.land/r/motivefixture/counter"

func Attempt(cur realm) {
    counter.Increment(cross(cur))
}
