import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure Java 17 deterministic runway and default-alive survival engine for Canary (formerly AliveLedger).
 */
public class CanaryRunwayService {

    public record RunwayInput(
        BigDecimal cashBalance,
        BigDecimal monthlyRevenue,
        BigDecimal monthlyExpenses,
        BigDecimal monthlyGrowthRate
    ) {}

    public record RunwayResult(
        BigDecimal netBurn,
        boolean defaultAlive,
        Integer zeroCashMonths
    ) {}

    public RunwayResult evaluate(RunwayInput in) {
        if (in == null || in.cashBalance() == null || in.monthlyRevenue() == null
                || in.monthlyExpenses() == null || in.monthlyGrowthRate() == null) {
            throw new IllegalArgumentException("all runway inputs are required");
        }
        if (in.cashBalance().compareTo(BigDecimal.ZERO) < 0
                || in.monthlyRevenue().compareTo(BigDecimal.ZERO) < 0
                || in.monthlyExpenses().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("cash, revenue, and expenses must be non-negative");
        }

        BigDecimal initialBurn = in.monthlyExpenses().subtract(in.monthlyRevenue()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal cash = in.cashBalance();
        BigDecimal rev = in.monthlyRevenue();
        BigDecimal growthFactor = BigDecimal.ONE.add(in.monthlyGrowthRate());

        for (int month = 1; month <= 120; month++) {
            BigDecimal net = rev.subtract(in.monthlyExpenses());
            if (net.compareTo(BigDecimal.ZERO) >= 0) {
                return new RunwayResult(initialBurn, true, null);
            }
            cash = cash.add(net);
            if (cash.compareTo(BigDecimal.ZERO) <= 0) {
                return new RunwayResult(initialBurn, false, month);
            }
            rev = rev.multiply(growthFactor);
        }
        return new RunwayResult(initialBurn, true, null);
    }

    public static void main(String[] args) {
        System.out.println("{\"service\":\"canary-runway\",\"status\":\"ready\"}");
    }
}
