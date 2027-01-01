import java.math.BigDecimal;

public class CanaryRunwayServiceTest {
    private static void assertEq(Object expected, Object actual, String label) {
        if ((expected == null && actual != null) || (expected != null && !expected.equals(actual))) {
            throw new AssertionError(label + ": expected=" + expected + " actual=" + actual);
        }
    }

    public static void main(String[] args) {
        CanaryRunwayService svc = new CanaryRunwayService();

        var burning = svc.evaluate(new CanaryRunwayService.RunwayInput(
            new BigDecimal("100000"), new BigDecimal("10000"),
            new BigDecimal("35000"), new BigDecimal("0.00")
        ));
        assertEq(new BigDecimal("25000.00"), burning.netBurn(), "net burn");
        assertEq(false, burning.defaultAlive(), "not default alive");
        assertEq(4, burning.zeroCashMonths(), "zero cash in 4 months");

        var alive = svc.evaluate(new CanaryRunwayService.RunwayInput(
            new BigDecimal("500000"), new BigDecimal("40000"),
            new BigDecimal("50000"), new BigDecimal("0.10")
        ));
        assertEq(true, alive.defaultAlive(), "default alive with 10% growth");
        assertEq(null, alive.zeroCashMonths(), "never hits zero");

        boolean threw = false;
        try {
            svc.evaluate(new CanaryRunwayService.RunwayInput(
                new BigDecimal("-1"), BigDecimal.ZERO, BigDecimal.ONE, BigDecimal.ZERO));
        } catch (IllegalArgumentException expected) {
            threw = true;
        }
        assertEq(true, threw, "rejects negative cash");

        System.out.println("CanaryRunwayServiceTest: ALL PASSED");
    }
}
