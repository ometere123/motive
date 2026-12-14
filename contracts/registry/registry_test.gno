package registry

import "testing"

func TestPublisherQuota(t *testing.T) {
    if !withinQuota(0) || !withinQuota(127) || withinQuota(-1) || withinQuota(128) { t.Fatal("publisher quota boundary failed") }
}
func TestInvalidIDs(t *testing.T) {
    for _, id := range []string{"", "UPPER", "contains:separator", "slash/path"} { if validID(id) { t.Fatal("invalid ID accepted", id) } }
    if !validID("app-1") { t.Fatal("valid ID rejected") }
}
func TestBoundedList(t *testing.T) {
    got := List(0, 1)
    if len(got) != 0 { t.Fatal("expected empty list") }
    defer func() { if recover() == nil { t.Fatal("expected invalid limit to panic") } }()
    List(0, 51)
}

func expectRegistryPanic(t *testing.T, expected string, attempt func()) {
    defer func() {
        if got := recover(); got != expected {
            t.Fatal("unexpected failure", got, expected)
        }
    }()
    attempt()
}

func TestRegistryLimits(t *testing.T) {
    owner := address("g104eg0rfq5lguumljngzkstwzmqvglcp2c9gg3r")
    for _, start := range []int{-1, 1} {
        expectRegistryPanic(t, "invalid range", func(){ List(start, 1) })
    }
    if len(List(0, 50)) != 0 { t.Fatal("unexpected entries") }
    expectRegistryPanic(t, "invalid range", func(){ List(0, 0) })
    name := "abcdefghijklmnopqrstuvwxabcdefghijklmnopqrstuvwx"
    if !validID(name) || validID(name+"y") { t.Fatal("ID size boundary") }
    payload := "x"
    for i:=0; i<13; i++ { payload += payload }
    expectRegistryPanic(t, "invalid publication", func(){ publish(owner,"app",name,1,"",payload+"x","") })
    expectRegistryPanic(t, "invalid publication", func(){ publish(owner,"app",name,1,"","","") })
    expectRegistryPanic(t, "digest mismatch", func(){ publish(owner,"app",name,1,"",payload,"") })
    expectRegistryPanic(t, "version must advance by one", func(){ publish(owner,"app",name,2,"",payload,"") })
    if total != 0 { t.Fatal("rejected publication mutated registry") }
    total = 100000
    expectRegistryPanic(t, "registry capacity reached", func(){ publish(owner,"app",name,1,"",payload,"") })
    total = 0
    publish(owner,"app",name,1,"18f8d2eb4a387bbc1e37ec099a7326805739bc9c99ecf0f14b808a5bcb65bf49",payload,"")
    row, ok := Get(owner,"app",name,1)
    if !ok || row.Payload != payload || len(List(0,50)) != 1 { t.Fatal("maximum valid payload was not retained") }
}
