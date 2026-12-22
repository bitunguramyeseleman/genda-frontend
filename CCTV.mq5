//+------------------------------------------------------------------+
//|                                       SMC_ICT_Scalper.mq5       |
//|              Smart Money Concepts / ICT Scalping Expert Advisor  |
//|   v3.32 - H4/M30/M15 multi-timeframe collection |
//+------------------------------------------------------------------+
#property copyright "Copyright 2025, SMC/ICT Scalper"
#property version   "3.32"
#property description "SMC/ICT Scalper v3.32 - H4 bias / M30 confirmation / M15 Entry+Exit AI collection"
#property strict



#include <Trade\Trade.mqh>
#include <Trade\PositionInfo.mqh>
#include <Trade\SymbolInfo.mqh>
#include <Trade\AccountInfo.mqh>
#include <Trade\DealInfo.mqh>



// Analyzer constants
#define EMA_FAST_PERIOD     21
#define EMA_SLOW_PERIOD     50
#define OB_IMPULSE_ATR      0.8     
#define OB_TOLERANCE_ATR    0.25    



// Persistent reason codes for EA-initiated exits. These are diagnostic metadata,
// not trade signals. A code is written before sending a close request and consumed on final close.
string SMCExitReasonKey(long positionId) { return StringFormat("SMC_EXIT_R_%I64d", positionId); }
string SMCTrailingActiveKey(long positionId) { return StringFormat("SMC_TRAIL_A_%I64d", positionId); }
string SMCStopModifyAttemptKey(long positionId) { return StringFormat("SMC_MOD_T_%I64d_%I64d", AccountInfoInteger(ACCOUNT_LOGIN), positionId); }
string SMCStopModifyWarningKey(long positionId) { return StringFormat("SMC_MOD_W_%I64d_%I64d", AccountInfoInteger(ACCOUNT_LOGIN), positionId); }
string SMCExitReasonFromCode(double code)
{
   int c=(int)code;
   if(c==1) return "TIME_EXIT";
   if(c==2) return "PROFIT_LOCK_EXIT";
   if(c==3) return "BASKET_TAKE_PROFIT";
   if(c==4) return "BASKET_STOP_LOSS";
   if(c==5) return "BASKET_PROFIT_LOCK";
   if(c==6) return "OPPOSITE_SIGNAL_EXIT";
   if(c==7) return "USER_MANUAL_CLOSE";
   if(c==8) return "STRUCTURE_CHOCH_EXIT";
   if(c==9) return "STRUCTURE_BOS_EXIT";
   return "EA_MANAGED_EXIT_UNKNOWN";
}



//+------------------------------------------------------------------+
//| Enumerations                                                     |
//+------------------------------------------------------------------+
enum ENUM_SIGNAL
{
   SIGNAL_NONE = 0,
   SIGNAL_BUY  = 1,
   SIGNAL_SELL = -1
};



enum ENUM_SESSION
{
   SESSION_SYDNEY,
   SESSION_TOKYO,
   SESSION_LONDON,
   SESSION_NEWYORK,
   SESSION_OFF
};



//+------------------------------------------------------------------+
//| Input Parameters                                                 |
//+------------------------------------------------------------------+
input group "=== General ==="
input ulong    InpMagic              = 20250101;      // Magic Number
input bool     InpEnableAlerts       = false;         // MT5 Alerts
input bool     InpEnablePush         = false;         // Mobile Push
input bool     InpEnableEmail        = false;         // Email Notifications



input group "=== Scalping Mode ==="
input int      InpScanIntervalSec    = 15;            // Intra-bar scan interval (seconds)



// Fixed timeframe hierarchy for this collection build:
// H4 = primary market bias, M30 = trend confirmation, M15 = SMC entry/structure-exit timeframe.
// M1 is intentionally not used as an entry timeframe.
#define SMC_BIAS_TF       PERIOD_H4
#define SMC_CONFIRM_TF    PERIOD_M30
#define SMC_ENTRY_TF      PERIOD_M15



input group "=== Confidence Engine ==="
input int      InpMinConfidence      = 30;            // Minimum Confidence (Score, not probability) [v3.17: was 25]
input int      W_BOS                 = 20;            // Weight: BOS
input int      W_CHoCH               = 20;            // Weight: CHoCH
input int      W_LiqSweep            = 20;            // Weight: Liquidity Sweep
input int      W_OrderBlock          = 15;            // Weight: Order Block
input int      W_FVG                 = 10;            // Weight: Fair Value Gap
input int      W_PremDisc            = 10;            // Weight: Premium/Discount
input int      W_HTFAlign            = 5;             // Weight: HTF Alignment



input group "=== Risk Management ==="
input double   InpRiskPercentPerTrade = 2.0;          // Legacy/grid sizing only; not used by standard fixed-lot entries
input bool     InpBypassRiskLimitsInDemoCollection = true; // Bypass account/daily risk gates only in demo/tester collection
input double   InpMaxLotSize          = 0.05;         // Hard maximum volume for every entry (broker lots; retained collection safety cap)
input int      InpMaxOpenTrades      = 4;             // Used when demo-collection risk bypass is OFF
input int      InpMaxDailyTrades     = 500;           // Used when demo-collection risk bypass is OFF
input double   InpMaxDailyLossPct    = 50.0;          // Used when demo-collection risk bypass is OFF
input double   InpMaxDrawdownPct     = 10.0;          // Used when demo-collection risk bypass is OFF
input double   InpMaxSpreadPoints    = 60;            // Maximum Spread (points)
input int      InpStopLossPoints     = 0;             // Legacy mode only; ignored when structure-only exit is ON
input int      InpATRPeriod          = 14;            // ATR Period
input double   InpATRMultiplier      = 1.5;           // Legacy SL/grid sizing only
input double   InpFixedLotSize       = 0.05;          // Fixed volume for standard entries (broker lots)



input group "=== Broker Compatibility ==="
input bool     InpAllowCentAccount   = true;          // Auto-detect cent accounts
input bool     InpBrokerSanityCheck  = true;          // Print broker info on init
input int      InpHardSpreadWarn     = 80;            // Warn if broker spread exceeds this



input group "=== EXIT AI / STRUCTURE-BASED EXIT ==="
input bool     InpUseStructureOnlyExit = true;        // TRUE: no broker SL/TP, no trailing/basket/time exits
input bool     InpExitOnOppositeCHoCH = true;          // Close BUY on bearish CHoCH; close SELL on bullish CHoCH
input bool     InpExitOnOppositeBOS   = false;         // Optional earlier exit on opposite BOS (OFF by default)

input group "=== LEGACY FIXED SL/TP + TRAILING (used only when StructureOnlyExit=false) ==="
input double   InpTakeProfitPoints   = 0;             // Fixed TP points (legacy mode only)
input bool     InpUseRiskRewardTP    = false;          // Risk/reward TP (legacy mode only)
input double   InpTakeProfitRR       = 1.5;           // TP distance = SL distance * risk/reward ratio
input double   InpProfitTrigger      = 30;            // Profit-lock trigger points (legacy mode only)
input double   InpLockProfit         = 15;            // Profit-lock points (legacy mode only)
input double   InpTrailingDistance   = 20;            // Trailing distance points (legacy mode only)
input double   InpTrailingStep       = 10;            // Trailing step points (legacy mode only)
input int      InpMaxTradeMinutes    = 0;             // Legacy time exit; disabled by default (0 = OFF)
input bool     InpCloseOnBreakEven   = false;         // Legacy mode only



input group "=== Continuous Trading Control ==="
input int      InpMaxTradesPerMinute = 3;             // Max new trades per minute
input bool     InpOneTradePerBar     = false;          // One trade per entry-TF bar
input bool     InpOneTradePerDirection = true;       // One trade per direction
input int      InpCooldownSeconds    = 30;            // Cooldown between trades



input group "=== Trading Sessions ==="
input bool     InpUseSessions        = true;          // Enable Session Filter
input bool     InpTradeSydney        = false;         // Trade Sydney (21-06 UTC)
input bool     InpTradeTokyo         = true;          // Trade Tokyo (00-09 UTC)
input bool     InpTradeLondon        = true;          // Trade London (07-16 UTC)
input bool     InpTradeNewYork       = true;          // Trade New York (12-21 UTC)
input bool     InpAutoDetectServerGMTOffset = true;   // Auto-detect live broker server UTC offset
input int      InpServerGMTOffset    = 2;             // Manual/fallback server GMT offset (hours)



input group "=== Filters ==="
input bool     InpUseHTFTrendFilter  = true;          // Legacy switch; H4/M30 trend alignment remains mandatory
input bool     InpUseATRFilter       = true;          // ATR Volatility Filter
input bool     InpUseSpreadFilter    = true;          // Spread Filter (KEEP TRUE)
input bool     InpUseVolumeFilter    = true;          // Tick Volume Filter



input group "=== AI Training Data Logger (Stage 2) ==="
input bool     InpEnableAILogging    = true;                 // Log SMC setup features and trade outcomes
input string   InpAILogFile          = "SMC_AI_training_v9_mtf_entry.csv"; // Separate dataset; do not mix v3.30 outcomes
input bool     InpAIUseCommonFiles   = true;                 // Save under Terminal Common\Files (path printed on init)
input bool     InpLogWhilePaused     = true;                 // Continue recording market/candidates while trading is paused
input bool     InpAIDataCollectionDemoMode = true;            // Relax entry threshold only in tester/demo; blocks new live-account entries
input bool     InpEnableRawTickLogging = false;               // Optional: CopyTicks synchronization can briefly delay this EA; prefer the separate logger
input string   InpAIRawTickFile       = "SMC_AI_ticks_v1.csv"; // Raw tick CSV (default is separated by symbol/magic)
input int      InpRawTickBatchSize    = 2000;                  // Maximum ticks retrieved per OnTick pass
input bool     InpEnableDOMLevelLogging = true;               // Save each visible DOM level to a separate CSV
input string   InpAIDOMFile           = "SMC_AI_dom_snapshots_v3.csv"; // Compact DOM CSV; one row per snapshot, all levels preserved
input int      InpDOMMinIntervalMs    = 0;                     // 0=log each changed book state; >0 throttles changed snapshots; identical states are deduplicated



input group "=== OPEN POSITION STATE LOGGER (EXIT AI) ==="
input bool     InpEnablePositionStateLogging = true;            // Log each EA-owned open position for offline EXIT AI labels
input string   InpAIPositionStateFile = "SMC_AI_position_state_v5.csv"; // v5 adds H4/M30 trend context; older files preserved
input int      InpPositionStateIntervalSec = 1;                 // Minimum interval per position, driven by incoming quotes



input group "=== MARKET REGIME ENGINE ==="
input bool     InpUseRegimeFilter    = true;          // Enable regime-aware entry filter
input int      InpRegimeATRLookback  = 30;            // ATR average lookback bars
input double   InpHighVolATRRatio    = 1.80;          // Current ATR / average ATR = high volatility
input bool     InpAllowHighVolatility = false;        // Usually false for safety
input bool     InpAllowRangeRegime   = true;          // Allow range regime if SMC setup passes



input group "=== BASKET MANAGEMENT ==="
input bool     InpEnableBasketManager = false;        // OFF for structure-exit collection; legacy mode only
input double   InpBasketTakeProfitMoney = 10.0;       // Close basket at this floating P/L (ACCOUNT currency)
input double   InpBasketStopLossMoney = 25.0;         // Emergency basket loss cap (account currency)
input double   InpBasketProfitLockStart = 5.0;        // Start basket profit lock at this floating P/L
input double   InpBasketProfitLockGiveback = 2.0;     // Close basket if profit falls this far from its peak
input bool     InpCloseOppositeBeforeEntry = false;   // OFF in structure-exit collection; CHoCH/BOS manages reversals



input group "=== CONTROLLED GRID / RECOVERY ==="
input bool     InpEnableGrid         = false;         // OFF by default; test on demo first
input int      InpGridMaxOrdersPerCycle = 10;         // Hard cap for positions in one directional cycle
input double   InpGridStepATR        = 1.0;           // Add only after an adverse move of this many ATRs
input double   InpGridRiskFraction   = 0.25;          // Grid order risk as fraction of normal risk
input int      InpGridCooldownSeconds = 60;           // Minimum seconds between grid additions
input bool     InpEnableRecovery     = false;         // Reduced-risk recovery, not martingale
input double   InpRecoveryLotMultiplier = 0.80;       // Must stay <= 1.0; never increases lot after losses



input group "=== Dashboard ==="
input bool     InpShowDashboard      = true;          // Show Dashboard
input int      InpDashX              = 10;            // Dashboard X
input int      InpDashY              = 20;            // Dashboard Y
input color    InpDashBg             = C'20,20,30';   // Dashboard Background
input color    InpDashText           = clrWhite;      // Dashboard Text
input color    InpDashAccent         = clrGold;       // Dashboard Accent
input color    InpDashGood           = clrLime;       // Dashboard Good
input color    InpDashBad            = clrRed;        // Dashboard Bad



//+------------------------------------------------------------------+
//| Structures                                                       |
//+------------------------------------------------------------------+
struct SSwing
{
   datetime time;
   double   price;
   bool     isHigh;
};



struct SSetup
{
   ENUM_SIGNAL signal;
   int         confidence;
   bool        bos;
   bool        choch;
   bool        liqSweep;
   bool        orderBlock;
   bool        fvg;
   bool        premDisc;
   bool        htfAlign;
   double      entryPrice;
   double      stopLoss;
    double      takeProfit;
    string      reason;
    // Logger metadata: raw pattern scores and each filter are kept separate.
    bool        filterHTFPass;
    bool        filterSpreadPass;
    bool        filterATRPass;
    bool        filterSessionPass;
    bool        filterVolumePass;
    bool        filtersPass;
    bool        confidencePass;
    bool        setupEligible;
};



//+------------------------------------------------------------------+
//| Class: SMC Market Analyzer                                       |
//+------------------------------------------------------------------+
class CSMCAnalyzer
{
private:
   string            m_symbol;
   ENUM_TIMEFRAMES   m_tf;
   int               m_atrHandle;
   int               m_emaFastHandle;
   int               m_emaSlowHandle;



public:
   CSMCAnalyzer(void)
   {
      m_atrHandle = INVALID_HANDLE;
      m_emaFastHandle = INVALID_HANDLE;
      m_emaSlowHandle = INVALID_HANDLE;
   }



   ~CSMCAnalyzer(void)
   {
      if(m_atrHandle     != INVALID_HANDLE) IndicatorRelease(m_atrHandle);
      if(m_emaFastHandle != INVALID_HANDLE) IndicatorRelease(m_emaFastHandle);
      if(m_emaSlowHandle != INVALID_HANDLE) IndicatorRelease(m_emaSlowHandle);
   }



   bool Init(string symbol, ENUM_TIMEFRAMES tf, int atrPeriod)
   {
      m_symbol = symbol;
      m_tf     = tf;
      m_atrHandle     = iATR(symbol, tf, atrPeriod);
      m_emaFastHandle = iMA(symbol, tf, EMA_FAST_PERIOD, 0, MODE_EMA, PRICE_CLOSE);
      m_emaSlowHandle = iMA(symbol, tf, EMA_SLOW_PERIOD, 0, MODE_EMA, PRICE_CLOSE);
      return (m_atrHandle     != INVALID_HANDLE &&
              m_emaFastHandle != INVALID_HANDLE &&
              m_emaSlowHandle != INVALID_HANDLE);
   }



   double GetATR(int shift = 0)
   {
      if(shift < 0 || m_atrHandle == INVALID_HANDLE) return 0.0;
      if(BarsCalculated(m_atrHandle) <= shift) return 0.0;
      double value[];
      ArraySetAsSeries(value, true);
      ResetLastError();
      int copied = CopyBuffer(m_atrHandle, 0, shift, 1, value);
      if(copied != 1) return 0.0;
      if(!MathIsValidNumber(value[0]) || value[0] == EMPTY_VALUE || value[0] <= 0.0)
         return 0.0;
      return value[0];
   }



   bool ATRVolatilityOK(int lookback = 20, double minimumRatio = 0.5)
   {
      if(m_atrHandle == INVALID_HANDLE || lookback < 2 || minimumRatio < 0.0)
         return false;
      int needed = lookback + 1;
      if(BarsCalculated(m_atrHandle) < needed + 1) return false;
      double values[];
      ArraySetAsSeries(values, true);
      ResetLastError();
      int copied = CopyBuffer(m_atrHandle, 0, 1, needed, values);
      if(copied != needed) return false;
      double latest = values[0];
      if(!MathIsValidNumber(latest) || latest == EMPTY_VALUE || latest <= 0.0)
         return false;
      double sum = 0.0;
      for(int i = 1; i < needed; i++)
      {
         if(!MathIsValidNumber(values[i]) || values[i] == EMPTY_VALUE || values[i] <= 0.0)
            return false;
         sum += values[i];
      }
      double average = sum / (double)lookback;
      return (average > 0.0 && latest >= average * minimumRatio);
   }



   void FindSwings(SSwing &swings[], int lookback = 50, int strength = 3)
   {
      ArrayResize(swings, 0);
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      int requested = lookback + strength * 2;
      int copied = CopyRates(m_symbol, m_tf, 1, requested, rates);
      if(copied < requested) return;



      // rates[0] is the most recent fully closed bar; the forming candle is excluded.
      for(int i = copied - strength - 1; i >= strength; i--)
      {
         bool isHigh = true, isLow = true;
         for(int j = 1; j <= strength; j++)
         {
            if(rates[i].high <= rates[i-j].high || rates[i].high <= rates[i+j].high) isHigh = false;
            if(rates[i].low  >= rates[i-j].low  || rates[i].low  >= rates[i+j].low)  isLow  = false;
         }
         if(isHigh)
         {
            int sz = ArraySize(swings);
            ArrayResize(swings, sz + 1);
            swings[sz].time   = rates[i].time;
            swings[sz].price  = rates[i].high;
            swings[sz].isHigh = true;
         }
         if(isLow)
         {
            int sz = ArraySize(swings);
            ArrayResize(swings, sz + 1);
            swings[sz].time   = rates[i].time;
            swings[sz].price  = rates[i].low;
            swings[sz].isHigh = false;
         }
      }
   }



   bool DetectBOS(bool bullish)
   {
      SSwing swings[];
      FindSwings(swings, 60, 3);
      if(ArraySize(swings) < 2) return false;
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      if(CopyRates(m_symbol, m_tf, 0, 5, rates) < 5) return false;
      double lastClose = rates[1].close;
      for(int i = ArraySize(swings) - 1; i >= 0; i--)
      {
         if(swings[i].time >= rates[1].time) continue;
         if(bullish && swings[i].isHigh) return (lastClose > swings[i].price);
         if(!bullish && !swings[i].isHigh) return (lastClose < swings[i].price);
      }
      return false;
   }



   bool DetectCHoCH(bool bullish)
   {
      SSwing swings[];
      FindSwings(swings, 60, 3);
      if(ArraySize(swings) < 4) return false;



      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      if(CopyRates(m_symbol, m_tf, 0, 4, rates) < 4) return false;
      const double lastClosedClose = rates[1].close;
      const double previousClosedClose = rates[2].close;



      // FindSwings returns oldest -> newest; these arrays are newest -> oldest.
      SSwing highs[], lows[];
      for(int i = ArraySize(swings) - 1; i >= 0; i--)
      {
         int sz;
         if(swings[i].isHigh)
         {
            sz = ArraySize(highs); ArrayResize(highs, sz + 1); highs[sz] = swings[i];
         }
         else
         {
            sz = ArraySize(lows); ArrayResize(lows, sz + 1); lows[sz] = swings[i];
         }
      }
      if(ArraySize(highs) < 2 || ArraySize(lows) < 2) return false;



      if(bullish)
      {
         // Prior lower-high/lower-low structure, then a closed-bar break above latest lower high.
         bool priorDowntrend = highs[0].price < highs[1].price && lows[0].price < lows[1].price;
         // CHoCH is the actual closed-bar cross of the latest confirmed lower-high level.
         return priorDowntrend && previousClosedClose <= highs[0].price && lastClosedClose > highs[0].price;
      }



      // Prior higher-high/higher-low structure, then a closed-bar break below latest higher low.
      bool priorUptrend = highs[0].price > highs[1].price && lows[0].price > lows[1].price;
      // CHoCH is the actual closed-bar cross of the latest confirmed higher-low level.
      return priorUptrend && previousClosedClose >= lows[0].price && lastClosedClose < lows[0].price;
   }



   bool DetectLiquiditySweep(bool bullish)
   {
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      if(CopyRates(m_symbol, m_tf, 0, 30, rates) < 30) return false;
      for(int i = 1; i < 8; i++)
      {
         double bodyHigh = MathMax(rates[i].open, rates[i].close);
         double bodyLow  = MathMin(rates[i].open, rates[i].close);
         double wickHigh = rates[i].high;
         double wickLow  = rates[i].low;
         if(bullish)
         {
            double priorLow = rates[i+1].low;
            for(int k = i + 2; k < i + 10 && k < 30; k++)
               priorLow = MathMin(priorLow, rates[k].low);
            if(wickLow < priorLow && bodyLow > priorLow) return true;
         }
         else
         {
            double priorHigh = rates[i+1].high;
            for(int k = i + 2; k < i + 10 && k < 30; k++)
               priorHigh = MathMax(priorHigh, rates[k].high);
            if(wickHigh > priorHigh && bodyHigh < priorHigh) return true;
         }
      }
      return false;
   }



   bool DetectOrderBlock(bool bullish, double &obHigh, double &obLow)
   {
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      if(CopyRates(m_symbol, m_tf, 0, 30, rates) < 30) return false;
      double atr = GetATR(1);
      if(atr <= 0.0) return false;
      double tol = atr * OB_TOLERANCE_ATR;
      double price = SymbolInfoDouble(m_symbol, bullish ? SYMBOL_BID : SYMBOL_ASK);
      for(int i = 2; i < 20; i++)
      {
         double atrI = GetATR(i-1);
         if(atrI <= 0.0) continue;
         double move = MathAbs(rates[i-1].close - rates[i-1].open);
         if(move <= atrI * OB_IMPULSE_ATR) continue;
         if(bullish && rates[i].close < rates[i].open && rates[i-1].close > rates[i].high)
         {
            obHigh = rates[i].high;
            obLow  = rates[i].low;
            if(price >= obLow - tol && price <= obHigh + tol) return true;
         }
         if(!bullish && rates[i].close > rates[i].open && rates[i-1].close < rates[i].low)
         {
            obHigh = rates[i].high;
            obLow  = rates[i].low;
            if(price >= obLow - tol && price <= obHigh + tol) return true;
         }
      }
      return false;
   }



   bool DetectFVG(bool bullish)
   {
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      if(CopyRates(m_symbol, m_tf, 0, 10, rates) < 10) return false;
      double price = SymbolInfoDouble(m_symbol, bullish ? SYMBOL_BID : SYMBOL_ASK);
      for(int i = 2; i < 9; i++)
      {
         if(bullish)
         {
            if(rates[i-1].low > rates[i+1].high)
            {
               double gapLow  = rates[i+1].high;
               double gapHigh = rates[i-1].low;
               if(price >= gapLow && price <= gapHigh) return true;
            }
         }
         else
         {
            if(rates[i+1].low > rates[i-1].high)
            {
               double gapHigh = rates[i+1].low;
               double gapLow  = rates[i-1].high;
               if(price <= gapHigh && price >= gapLow) return true;
            }
         }
      }
      return false;
   }



   bool DetectPremiumDiscount(bool bullish, bool &inDiscount, bool &inPremium)
   {
      inDiscount = false; inPremium = false;
      double high = 0, low = 0;
      int lookback = 50;
      MqlRates rates[];
      ArraySetAsSeries(rates, true);
      // Request 50 fully closed bars so the range does not depend on the forming bar.
      if(CopyRates(m_symbol, m_tf, 1, lookback, rates) < lookback) return false;
      for(int i = 0; i < lookback; i++)
      {
         if(rates[i].high > high) high = rates[i].high;
         if(low == 0 || rates[i].low < low) low = rates[i].low;
      }
      double range = high - low;
      if(range <= 0) return false;
      double eq = low + range * 0.5;
      double price = SymbolInfoDouble(m_symbol, bullish ? SYMBOL_BID : SYMBOL_ASK);
      inDiscount = (price < eq);
      inPremium  = (price > eq);
      if(bullish) return inDiscount;
      return inPremium;
   }



   bool HasHTFTrendData()
   {
      if(m_emaFastHandle == INVALID_HANDLE || m_emaSlowHandle == INVALID_HANDLE) return false;
      if(BarsCalculated(m_emaFastHandle) < 2 || BarsCalculated(m_emaSlowHandle) < 2) return false;
      double fast[], slow[];
      ArraySetAsSeries(fast, true);
      ArraySetAsSeries(slow, true);
      if(CopyBuffer(m_emaFastHandle, 0, 1, 1, fast) != 1) return false;
      if(CopyBuffer(m_emaSlowHandle, 0, 1, 1, slow) != 1) return false;
      return (MathIsValidNumber(fast[0]) && MathIsValidNumber(slow[0]) &&
              fast[0] != EMPTY_VALUE && slow[0] != EMPTY_VALUE && fast[0] > 0.0 && slow[0] > 0.0);
   }



   int GetHTFTrend()
   {
      double emaFast[], emaSlow[];
      ArraySetAsSeries(emaFast, true);
      ArraySetAsSeries(emaSlow, true);
      if(CopyBuffer(m_emaFastHandle, 0, 0, 2, emaFast) < 2) return 0;
      if(CopyBuffer(m_emaSlowHandle, 0, 0, 2, emaSlow) < 2) return 0;
      if(!MathIsValidNumber(emaFast[1]) || !MathIsValidNumber(emaSlow[1]) ||
         emaFast[1] == EMPTY_VALUE || emaSlow[1] == EMPTY_VALUE) return 0;
      if(emaFast[1] > emaSlow[1]) return 1;
      if(emaFast[1] < emaSlow[1]) return -1;
      return 0;
   }
};



//+------------------------------------------------------------------+
//| Class: Risk Manager                                              |
//+------------------------------------------------------------------+
class CRiskManager
{
private:
   ulong    m_magic;
   string   m_symbol;
   int      m_maxOpen;
   int      m_maxDaily;
   double   m_maxDailyLossPct;
   double   m_maxDDpct;
   double   m_startBalance;
   double   m_peakEquity;
   string   m_peakGVName;
   double   m_dailyStartBalance;
   int      m_dailyTrades;
   datetime m_lastDayReset;
   int      m_consecWins;
   int      m_consecLosses;
   int      m_totalTrades;
   int      m_totalWins;
   bool     m_isCentAccount;



public:
   CRiskManager(void)
   {
      m_startBalance = 0; m_peakEquity = 0; m_peakGVName = "";
      m_dailyStartBalance = 0; m_dailyTrades = 0;
      m_lastDayReset = 0; m_consecWins = 0; m_consecLosses = 0;
      m_totalTrades = 0; m_totalWins = 0; m_isCentAccount = false;
   }



   bool DetectCentAccount(bool allow = true)
   {
      m_isCentAccount = false;
      if(!allow) return false;
      string curr = AccountInfoString(ACCOUNT_CURRENCY);
      StringToUpper(curr);
      m_isCentAccount = (StringFind(curr, "USC") >= 0 ||
                         StringFind(curr, "CENT") >= 0);
      return m_isCentAccount;
   }



   bool IsCentAccount() { return m_isCentAccount; }



   double GetEquityUSD()
   {
      double eq = AccountInfoDouble(ACCOUNT_EQUITY);
      if(m_isCentAccount) return eq / 100.0;
      return eq;
   }



   double GetBalanceUSD()
   {
      double bal = AccountInfoDouble(ACCOUNT_BALANCE);
      if(m_isCentAccount) return bal / 100.0;
      return bal;
   }



   void Init(ulong magic, string symbol, int maxOpen, int maxDaily, double maxDailyLoss, double maxDD,
             bool allowCent)
   {
      m_magic = magic; m_symbol = symbol;
      m_maxOpen = maxOpen; m_maxDaily = maxDaily;
      m_maxDailyLossPct = maxDailyLoss; m_maxDDpct = maxDD;



      DetectCentAccount(allowCent);



      m_startBalance = AccountInfoDouble(ACCOUNT_BALANCE);
      if(m_startBalance <= 0) m_startBalance = 10000.0;
      m_peakGVName = StringFormat("SMC_PEAK_%I64d_%I64u", AccountInfoInteger(ACCOUNT_LOGIN), magic);
      double currentEquity = AccountInfoDouble(ACCOUNT_EQUITY);
      m_peakEquity = currentEquity;
      if(GlobalVariableCheck(m_peakGVName))
      {
         double savedPeak = GlobalVariableGet(m_peakGVName);
         if(savedPeak > m_peakEquity) m_peakEquity = savedPeak;
      }
      if(m_peakEquity <= 0) m_peakEquity = m_startBalance;
      GlobalVariableSet(m_peakGVName, m_peakEquity);



      m_dailyStartBalance = AccountInfoDouble(ACCOUNT_BALANCE);
      if(m_dailyStartBalance <= 0) m_dailyStartBalance = m_startBalance;



      MqlDateTime dt;
      TimeToStruct(TimeCurrent(), dt);
      dt.hour = 0; dt.min = 0; dt.sec = 0;
      datetime dayStart = StructToTime(dt);
      m_lastDayReset = dayStart;



      HistorySelect(dayStart, TimeCurrent());
      int today = 0;
      for(int i = 0; i < HistoryDealsTotal(); i++)
      {
         ulong t = HistoryDealGetTicket(i);
         if(t == 0) continue;
         if(HistoryDealGetInteger(t, DEAL_MAGIC) != (long)magic) continue;
         if(HistoryDealGetString(t, DEAL_SYMBOL) != symbol) continue;
         long entryType = HistoryDealGetInteger(t, DEAL_ENTRY);
         if(entryType != DEAL_ENTRY_IN && entryType != DEAL_ENTRY_INOUT) continue;
         today++;
      }
      m_dailyTrades = today;
   }



   void CheckDayReset()
   {
      MqlDateTime dt;
      TimeToStruct(TimeCurrent(), dt);
      dt.hour = 0; dt.min = 0; dt.sec = 0;
      datetime today = StructToTime(dt);
      if(m_lastDayReset != today)
      {
         m_lastDayReset = today;
         m_dailyStartBalance = AccountInfoDouble(ACCOUNT_BALANCE);
         if(m_dailyStartBalance <= 0) m_dailyStartBalance = m_startBalance;
         m_dailyTrades = 0;
      }
   }



   int CountOpenPositions()
   {
      int count = 0;
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket == 0) continue;
         if(PositionGetInteger(POSITION_MAGIC) != (long)m_magic) continue;
         if(PositionGetString(POSITION_SYMBOL) != m_symbol) continue;
         count++;
      }
      return count;
   }



   bool IsDailyLossExceeded()
   {
      CheckDayReset();
      if(m_dailyStartBalance <= 0) return false;
      double equity = AccountInfoDouble(ACCOUNT_EQUITY);
      double lossPct = (m_dailyStartBalance - equity) / m_dailyStartBalance * 100.0;
      return (lossPct >= m_maxDailyLossPct);
   }



   bool IsDrawdownExceeded()
   {
      if(m_peakEquity <= 0) return false;
      double equity = AccountInfoDouble(ACCOUNT_EQUITY);
      double ddPct = (m_peakEquity - equity) / m_peakEquity * 100.0;
      return (ddPct >= m_maxDDpct);
   }



   bool CanOpen()
   {
      CheckDayReset();
      if(CountOpenPositions() >= m_maxOpen) return false;
      if(m_dailyTrades >= m_maxDaily) return false;
      if(IsDailyLossExceeded()) return false;
      if(IsDrawdownExceeded()) return false;
      return true;
   }



   void RegisterTrade() { m_dailyTrades++; m_totalTrades++; }



   void UpdateStats()
   {
      double eq = AccountInfoDouble(ACCOUNT_EQUITY);
      if(eq > m_peakEquity) { m_peakEquity = eq; if(m_peakGVName != "") GlobalVariableSet(m_peakGVName, m_peakEquity); }



      datetime from = (m_lastDayReset > 0) ? m_lastDayReset : TimeCurrent() - 86400 * 30;
      HistorySelect(from, TimeCurrent());
      int total = HistoryDealsTotal();
      int wins = 0, totalClosed = 0, streakW = 0, streakL = 0;



      for(int i = 0; i < total; i++)
      {
         ulong ticket = HistoryDealGetTicket(i);
         if(ticket == 0) continue;
         if(HistoryDealGetInteger(ticket, DEAL_MAGIC) != (long)m_magic) continue;
         if(HistoryDealGetString(ticket, DEAL_SYMBOL) != m_symbol) continue;
         if(HistoryDealGetInteger(ticket, DEAL_ENTRY) != DEAL_ENTRY_OUT) continue;
         double profit = HistoryDealGetDouble(ticket, DEAL_PROFIT) +
                         HistoryDealGetDouble(ticket, DEAL_SWAP) +
                         HistoryDealGetDouble(ticket, DEAL_COMMISSION);
         totalClosed++;
         if(profit > 0)      { wins++;    streakW++; streakL = 0; }
         else if(profit < 0) { streakL++; streakW = 0; }
      }
      m_totalWins    = wins;
      m_totalTrades  = totalClosed;
      m_consecWins   = streakW;
      m_consecLosses = streakL;
   }



   int    GetTotalTrades()  { return m_totalTrades; }
   int    GetTotalWins()    { return m_totalWins; }
   int    GetDailyTrades()  { CheckDayReset(); return m_dailyTrades; }
   int    GetConsecWins()   { return m_consecWins; }
   int    GetConsecLosses() { return m_consecLosses; }
   double GetWinRate()      { return (m_totalTrades > 0) ? (double)m_totalWins / m_totalTrades * 100.0 : 0.0; }



   void ResetEquityRiskBaseline()
   {
      double equity=AccountInfoDouble(ACCOUNT_EQUITY);
      double balance=AccountInfoDouble(ACCOUNT_BALANCE);
      if(equity<=0.0 || balance<=0.0)
      {
         Print("Risk baseline reset refused: current equity/balance is invalid.");
         return;
      }
      m_peakEquity=equity;
      if(m_peakGVName!="") GlobalVariableSet(m_peakGVName,m_peakEquity);
      m_dailyStartBalance=balance;
      MqlDateTime dt; TimeToStruct(TimeCurrent(),dt);
      dt.hour=0; dt.min=0; dt.sec=0;
      m_lastDayReset=StructToTime(dt);
      PrintFormat("Risk baseline explicitly reset to current equity %.2f / balance %.2f. This relaxes the old peak-drawdown reference.",equity,balance);
   }



   double GetDailyDDPct()
   {
      CheckDayReset();
      if(m_dailyStartBalance <= 0) return 0.0;
      double eq = AccountInfoDouble(ACCOUNT_EQUITY);
      return (m_dailyStartBalance - eq) / m_dailyStartBalance * 100.0;
   }



   double GetOverallDDPct()
   {
      if(m_peakEquity <= 0) return 0.0;
      double eq = AccountInfoDouble(ACCOUNT_EQUITY);
      return (m_peakEquity - eq) / m_peakEquity * 100.0;
   }
};



//+------------------------------------------------------------------+
//| Class: Trade Manager                                             |
//+------------------------------------------------------------------+
class CTradeManager
{
private:
   CTrade         m_trade;
   CPositionInfo  m_pos;
   ulong          m_magic;
   string         m_symbol;
   double         m_profitTrigger;
   double         m_lockProfit;
   double         m_trailDist;
   double         m_trailStep;
   int            m_maxTradeMinutes;
   bool           m_closeOnBreakEven;
   long           m_lastPositionId;
    ulong          m_lastDealTicket;
    double         m_lastDealPrice;
    datetime       m_lastDealTime;
    ulong          m_lastOrderTicket;
    ENUM_SIGNAL    m_lastOrderSignal;
    datetime       m_lastStopModifyAttempt;
    datetime       m_lastStopModifyWarning;
    double         m_point;
   int            m_digits;



public:
   CTradeManager(void)
   {
      m_lastPositionId = 0;
      m_lastDealTicket = 0;
      m_lastDealPrice = 0.0;
      m_lastDealTime = 0;
      m_lastOrderTicket = 0;
      m_lastOrderSignal = SIGNAL_NONE;
      m_lastStopModifyAttempt = 0;
      m_lastStopModifyWarning = 0;
   }



   void Init(ulong magic, string symbol, double trigger, double lock, double trailDist, double trailStep,
             int maxTradeMinutes, bool closeOnBreakEven)
   {
      m_magic = magic; m_symbol = symbol;
      m_profitTrigger = trigger; m_lockProfit = lock;
      m_trailDist = trailDist; m_trailStep = trailStep;
      m_maxTradeMinutes = maxTradeMinutes;
      m_closeOnBreakEven = closeOnBreakEven;
      m_point  = SymbolInfoDouble(symbol, SYMBOL_POINT);
      m_digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
      m_trade.SetExpertMagicNumber(magic);
      m_trade.SetDeviationInPoints(10);
      m_trade.SetTypeFillingBySymbol(symbol);
   }



   bool OpenTrade(ENUM_SIGNAL signal, double lot, double sl, double tp, string comment)
   {
      // Final volume guard: every order (standard or Grid) passes through here.
      // Never round a requested volume upward beyond the configured hard cap.
      double requestedLot = lot;
      double minLot = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MIN);
      double brokerMaxLot = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MAX);
      double volumeStep = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_STEP);
      double maxAllowedLot = MathMin(brokerMaxLot, InpMaxLotSize);

      if(!MathIsValidNumber(lot) || lot <= 0.0 || minLot <= 0.0 ||
         volumeStep <= 0.0 || maxAllowedLot < minLot)
      {
         PrintFormat("SMC Scalper: order blocked by lot guard. requested=%.8f min=%.8f step=%.8f brokerMax=%.8f configuredMax=%.8f.",
                     requestedLot, minLot, volumeStep, brokerMaxLot, InpMaxLotSize);
         return false;
      }

      lot = MathMin(lot, maxAllowedLot);
      lot = MathFloor((lot + 1e-12) / volumeStep) * volumeStep;
      int volumeDigits = 0;
      double stepScale = volumeStep;
      while(volumeDigits < 8 && MathAbs(stepScale - MathRound(stepScale)) > 1e-8)
      {
         stepScale *= 10.0;
         volumeDigits++;
      }
      lot = NormalizeDouble(lot, volumeDigits);

      if(lot < minLot - 1e-10 || lot > maxAllowedLot + 1e-10)
      {
         PrintFormat("SMC Scalper: order blocked; broker volume constraints cannot represent a lot at or below the %.4f cap. requested=%.8f normalized=%.8f min=%.8f step=%.8f.",
                     InpMaxLotSize, requestedLot, lot, minLot, volumeStep);
         return false;
      }
      if(lot < requestedLot - 1e-10)
         PrintFormat("SMC Scalper: lot capped/normalized from %.8f to %.8f (maximum %.4f).",
                     requestedLot, lot, InpMaxLotSize);

      m_lastPositionId = 0;
      m_lastDealTicket = 0;
      m_lastDealPrice = 0.0;
      m_lastDealTime = 0;
      m_lastOrderTicket = 0;
      m_lastOrderSignal = signal;
      bool ok = false;
      if(signal == SIGNAL_BUY)
         ok = m_trade.Buy(lot, m_symbol, 0, sl, tp, comment);
      else if(signal == SIGNAL_SELL)
         ok = m_trade.Sell(lot, m_symbol, 0, sl, tp, comment);
      uint rc = m_trade.ResultRetcode();
      bool accepted = (rc == TRADE_RETCODE_DONE || rc == TRADE_RETCODE_DONE_PARTIAL || rc == TRADE_RETCODE_PLACED);
      if(!ok || !accepted)
      {
         Print("SMC Scalper: Order rejected. retcode=", rc, " description=", m_trade.ResultRetcodeDescription());
         return false;
      }



      // Order/deal tickets are captured even if deal history has not synchronized yet.
      m_lastOrderTicket = m_trade.ResultOrder();
      m_lastDealTicket = m_trade.ResultDeal();
      m_lastDealPrice = m_trade.ResultPrice();
      m_lastDealTime = TimeCurrent();
      ResolveLastPositionId();
      if(m_lastPositionId<=0)
         Print("AI logger NOTICE: opening order accepted but position ID is not resolved yet. ENTRY will remain pending and be retried from trade transactions/history.");
      return true;
   }



   bool ResolveLastPositionId()
   {
      if(m_lastPositionId>0) return true;
      if(m_lastDealTicket>0 && HistoryDealSelect(m_lastDealTicket))
      {
         m_lastPositionId=(long)HistoryDealGetInteger(m_lastDealTicket,DEAL_POSITION_ID);
         m_lastDealPrice=HistoryDealGetDouble(m_lastDealTicket,DEAL_PRICE);
         m_lastDealTime=(datetime)HistoryDealGetInteger(m_lastDealTicket,DEAL_TIME);
         if(m_lastPositionId>0) return true;
      }
      // ResultOrder is an ORDER ticket, not a position ID. Use it to find the opening deal.
      if(m_lastOrderTicket>0 && HistorySelect(TimeCurrent()-86400*7,TimeCurrent()+60))
      {
         for(int i=HistoryDealsTotal()-1;i>=0;i--)
         {
            ulong deal=HistoryDealGetTicket(i);
            if(deal==0) continue;
            if((ulong)HistoryDealGetInteger(deal,DEAL_ORDER)!=m_lastOrderTicket) continue;
            if(HistoryDealGetString(deal,DEAL_SYMBOL)!=m_symbol) continue;
            if(HistoryDealGetInteger(deal,DEAL_MAGIC)!=(long)m_magic) continue;
            long entryType=HistoryDealGetInteger(deal,DEAL_ENTRY);
            if(entryType!=DEAL_ENTRY_IN && entryType!=DEAL_ENTRY_INOUT) continue;
            m_lastPositionId=(long)HistoryDealGetInteger(deal,DEAL_POSITION_ID);
            m_lastDealTicket=deal;
            m_lastDealPrice=HistoryDealGetDouble(deal,DEAL_PRICE);
            m_lastDealTime=(datetime)HistoryDealGetInteger(deal,DEAL_TIME);
            if(m_lastPositionId>0) return true;
         }
      }
      // Last fallback: scan positions by this EA, symbol, direction and fresh open time.
      // Resolve only when the match is unique; ambiguity must wait for OnTradeTransaction.
      long wantedType=(m_lastOrderSignal==SIGNAL_BUY ? POSITION_TYPE_BUY :
                       (m_lastOrderSignal==SIGNAL_SELL ? POSITION_TYPE_SELL : -1));
      int candidateCount=0;
      long candidateId=0;
      datetime candidateTime=0;
      double candidatePrice=0.0;
      for(int i=PositionsTotal()-1;i>=0;i--)
      {
         ulong ticket=PositionGetTicket(i);
         if(ticket==0) continue;
         if(PositionGetString(POSITION_SYMBOL)!=m_symbol) continue;
         if(PositionGetInteger(POSITION_MAGIC)!=(long)m_magic) continue;
         datetime openTime=(datetime)PositionGetInteger(POSITION_TIME);
         if(openTime<m_lastDealTime-120) continue;
         long posType=PositionGetInteger(POSITION_TYPE);
         if(wantedType!=-1 && posType!=wantedType) continue;
         long id=(long)PositionGetInteger(POSITION_IDENTIFIER);
         if(id<=0) continue;
         candidateCount++;
         candidateId=id; candidateTime=openTime; candidatePrice=PositionGetDouble(POSITION_PRICE_OPEN);
      }
      if(candidateCount==1)
      {
         m_lastPositionId=candidateId; m_lastDealTime=candidateTime; m_lastDealPrice=candidatePrice;
         return true;
      }
      if(candidateCount>1)
         Print("AI logger NOTICE: multiple recent positions match the fallback scan; waiting for order/deal history to avoid a false ENTRY link.");
      return false;
   }



   long     GetLastPositionId() { ResolveLastPositionId(); return m_lastPositionId; }
   ulong    GetLastDealTicket() { return m_lastDealTicket; }
   ulong    GetLastOrderTicket(){ return m_lastOrderTicket; }
   double   GetLastDealPrice()  { return m_lastDealPrice; }
   datetime GetLastDealTime()   { return m_lastDealTime; }



   bool IsBrokerSafeStop(bool isBuy, double marketPrice, double desiredSL)
   {
      double point=SymbolInfoDouble(m_symbol,SYMBOL_POINT);
      if(point<=0.0 || marketPrice<=0.0 || desiredSL<=0.0) return false;
      int stops=(int)SymbolInfoInteger(m_symbol,SYMBOL_TRADE_STOPS_LEVEL);
      int freeze=(int)SymbolInfoInteger(m_symbol,SYMBOL_TRADE_FREEZE_LEVEL);
      double minGap=(MathMax(stops,freeze)+1)*point;
      if(isBuy) return desiredSL < marketPrice-minGap;
      return desiredSL > marketPrice+minGap;
   }



   bool ModifyPositionSLChecked(ulong ticket, double newSL, double currentTP, long positionId, bool isBuy, double marketPrice)
   {
      datetime now=TimeCurrent();
      string attemptKey=(positionId>0 ? SMCStopModifyAttemptKey(positionId) : "");
      string warningKey=(positionId>0 ? SMCStopModifyWarningKey(positionId) : "");
      datetime lastAttempt=0, lastWarning=0;
      if(attemptKey!="" && GlobalVariableCheck(attemptKey)) lastAttempt=(datetime)GlobalVariableGet(attemptKey);
      else lastAttempt=m_lastStopModifyAttempt;
      if(now<lastAttempt) lastAttempt=0; // reset a stale timestamp if tester/server time moved backwards
      if(lastAttempt>0 && now-lastAttempt<2) return false;
      if(!IsBrokerSafeStop(isBuy,marketPrice,newSL))
      {
         if(warningKey!="" && GlobalVariableCheck(warningKey)) lastWarning=(datetime)GlobalVariableGet(warningKey);
         else lastWarning=m_lastStopModifyWarning;
         if(now<lastWarning) lastWarning=0;
         if(lastWarning==0 || now-lastWarning>=30)
         {
            PrintFormat("SMC Scalper: SL modify skipped for position %I64u; desired stop is inside broker stop/freeze distance.",ticket);
            if(warningKey!="") GlobalVariableSet(warningKey,(double)now); else m_lastStopModifyWarning=now;
         }
         return false;
      }
      if(attemptKey!="") GlobalVariableSet(attemptKey,(double)now); else m_lastStopModifyAttempt=now;
      int digits=(int)SymbolInfoInteger(m_symbol,SYMBOL_DIGITS);
      ResetLastError();
      bool ok=m_trade.PositionModify(ticket,NormalizeDouble(newSL,digits),currentTP);
      uint rc=m_trade.ResultRetcode();
      if(ok && (rc==TRADE_RETCODE_DONE || rc==TRADE_RETCODE_NO_CHANGES)) return true;
      if(warningKey!="" && GlobalVariableCheck(warningKey)) lastWarning=(datetime)GlobalVariableGet(warningKey);
      else lastWarning=m_lastStopModifyWarning;
      if(now<lastWarning) lastWarning=0;
      if(lastWarning==0 || now-lastWarning>=10)
      {
         Print("SMC Scalper: PositionModify failed for #",ticket," retcode=",rc,
               " description=",m_trade.ResultRetcodeDescription()," error=",GetLastError());
         if(warningKey!="") GlobalVariableSet(warningKey,(double)now); else m_lastStopModifyWarning=now;
      }
      return false;
   }



   void ManagePositions()
   {
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket == 0) continue;
         if(!m_pos.SelectByTicket(ticket)) continue;
         if(m_pos.Magic() != m_magic) continue;
         if(m_pos.Symbol() != m_symbol) continue;



         double openPrice = m_pos.PriceOpen();
         double currentSL = m_pos.StopLoss();
         double currentTP = m_pos.TakeProfit();



         if(m_maxTradeMinutes > 0)
         {
            datetime openTime = (datetime)m_pos.Time();
            if(TimeCurrent() - openTime >= m_maxTradeMinutes * 60)
            {
               long posId=(long)PositionGetInteger(POSITION_IDENTIFIER);
               if(posId>0) GlobalVariableSet(SMCExitReasonKey(posId),1.0);
               if(m_trade.PositionClose(ticket))
                  Print("SMC Scalper: [TIME EXIT] Closed #", ticket, " after ", m_maxTradeMinutes, " min");
               else if(posId>0 && GlobalVariableCheck(SMCExitReasonKey(posId))) GlobalVariableDel(SMCExitReasonKey(posId));
               continue;
            }
         }



         bool   isBuy = (m_pos.PositionType() == POSITION_TYPE_BUY);
         double dir   = isBuy ? 1.0 : -1.0;
         double price = SymbolInfoDouble(m_symbol, isBuy ? SYMBOL_BID : SYMBOL_ASK);
         double profitPoints = dir * (price - openPrice) / m_point;
         if(profitPoints < m_profitTrigger) continue;



         if(m_closeOnBreakEven)
         {
            long posId=(long)PositionGetInteger(POSITION_IDENTIFIER);
            if(posId>0) GlobalVariableSet(SMCExitReasonKey(posId),2.0);
            if(m_trade.PositionClose(ticket))
               Print("SMC Scalper: [PROFIT LOCK EXIT] Closed ", (isBuy ? "BUY" : "SELL"), " #", ticket,
                     " at +", (int)profitPoints, " pts");
            else if(posId>0 && GlobalVariableCheck(SMCExitReasonKey(posId))) GlobalVariableDel(SMCExitReasonKey(posId));
            continue;
         }



         double lockPrice = openPrice + dir * m_lockProfit * m_point;
         bool needLock = (currentSL == 0) || (isBuy ? currentSL < lockPrice : currentSL > lockPrice);
         if(needLock)
         {
            long posId=(long)PositionGetInteger(POSITION_IDENTIFIER);
            if(ModifyPositionSLChecked(ticket,lockPrice,currentTP,posId,isBuy,price))
            {
               currentSL=NormalizeDouble(lockPrice,m_digits);
               if(posId>0) GlobalVariableSet(SMCTrailingActiveKey(posId),1.0);
            }
         }



         double trailPrice = price - dir * m_trailDist * m_point;
         if(currentSL > 0 && dir * (trailPrice - currentSL) > m_trailStep * m_point)
         {
            long posId=(long)PositionGetInteger(POSITION_IDENTIFIER);
            if(ModifyPositionSLChecked(ticket,trailPrice,currentTP,posId,isBuy,price))
            {
               currentSL=NormalizeDouble(trailPrice,m_digits);
               if(posId>0) GlobalVariableSet(SMCTrailingActiveKey(posId),1.0);
            }
         }
      }
   }



   void CloseAll(int reasonCode=7) { CloseByType(-1,reasonCode); }



   // type: -1 = all, 0 = buys, 1 = sells. reasonCode records the caller's reason.
   void CloseByType(int type, int reasonCode=7)
   {
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket == 0) continue;
         if(!m_pos.SelectByTicket(ticket)) continue;
         if(m_pos.Magic() != m_magic) continue;
         if(m_pos.Symbol() != m_symbol) continue;
         if(type == 0 && m_pos.PositionType() != POSITION_TYPE_BUY) continue;
         if(type == 1 && m_pos.PositionType() != POSITION_TYPE_SELL) continue;
         long positionId=(long)PositionGetInteger(POSITION_IDENTIFIER);
         if(positionId>0) GlobalVariableSet(SMCExitReasonKey(positionId),(double)reasonCode);
         if(!m_trade.PositionClose(ticket))
         {
            if(positionId>0 && GlobalVariableCheck(SMCExitReasonKey(positionId))) GlobalVariableDel(SMCExitReasonKey(positionId));
            Print("SMC Scalper: close failed #", ticket, " retcode=", m_trade.ResultRetcode(),
                  " ", m_trade.ResultRetcodeDescription());
         }
      }
   }



   double GetFloatingPL()
   {
      double pl = 0;
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket == 0) continue;
         if(!m_pos.SelectByTicket(ticket)) continue;
         if(m_pos.Magic() != m_magic) continue;
         if(m_pos.Symbol() != m_symbol) continue;
         pl += m_pos.Profit() + m_pos.Swap() + m_pos.Commission();
      }
      return pl;
   }
};



//+------------------------------------------------------------------+
//| Class: Filter Manager (v3.17 - ArraySetAsSeries Fix)             |
//+------------------------------------------------------------------+
class CFilterManager
{
public:
   static bool SpreadOK(string symbol, double maxSpreadPoints)
   {
      // Use bid/ask from one tick. Preserve a zero spread if the broker/feed reports
      // positive, non-crossed quotes. Trading gate behavior is intentionally unchanged.
      MqlTick tick;
      ZeroMemory(tick);
      if(!SymbolInfoTick(symbol, tick)) return false;
      double point = SymbolInfoDouble(symbol, SYMBOL_POINT);
      if(point <= 0.0 || tick.time <= 0 || tick.bid <= 0.0 || tick.ask < tick.bid)
         return false;
      double spreadPoints = (tick.ask - tick.bid) / point;
      if(!MathIsValidNumber(spreadPoints) || spreadPoints < 0.0) return false;
      return (spreadPoints <= maxSpreadPoints);
   }



   static bool VolumeOK(string symbol, ENUM_TIMEFRAMES tf)
   {
      // Compare the latest closed candle against the 20 preceding closed candles.
      long vol[];
      ArraySetAsSeries(vol, true);
      if(CopyTickVolume(symbol, tf, 1, 21, vol) != 21) return false;
      if(vol[0] < 0) return false;
      double sum = 0.0;
      for(int i = 1; i <= 20; i++)
      {
         if(vol[i] < 0) return false;
         sum += (double)vol[i];
      }
      double avg = sum / 20.0;
      if(avg <= 0.0) return false;
      return ((double)vol[0] >= avg * 0.8);
   }



   static int UTCHour(int gmtOffset)
   {
      MqlDateTime dt;
      TimeToStruct(TimeCurrent(), dt);
      return (((dt.hour - gmtOffset) % 24) + 24) % 24;
   }



   static bool InRange(int hour, int from, int to)
   {
      if(from < to) return (hour >= from && hour < to);
      return (hour >= from || hour < to);
   }



   static ENUM_SESSION GetCurrentSession(int gmtOffset)
   {
      int h = UTCHour(gmtOffset);
      if(InRange(h, 7, 16))  return SESSION_LONDON;
      if(InRange(h, 12, 21)) return SESSION_NEWYORK;
      if(InRange(h, 0, 9))   return SESSION_TOKYO;
      if(InRange(h, 21, 6))  return SESSION_SYDNEY;
      return SESSION_OFF;
   }



   static bool SessionAllowed(int gmtOffset, bool syd, bool tok, bool lon, bool ny)
   {
      int h = UTCHour(gmtOffset);
      if(syd && InRange(h, 21, 6))  return true;
      if(tok && InRange(h, 0, 9))   return true;
      if(lon && InRange(h, 7, 16))  return true;
      if(ny  && InRange(h, 12, 21)) return true;
      return false;
   }
};



//+------------------------------------------------------------------+
//| Class: Dashboard                                                 |
//+------------------------------------------------------------------+
class CDashboard
{
private:
   int      m_x, m_y;
   color    m_bg, m_text, m_accent, m_good, m_bad;
   string   m_prefix;
   bool     m_visible;
   int      m_lineHeight;
   int      m_width;



   void CreateLabel(string name, int x, int y, string text, color clr, int fontSize = 9)
   {
      string full = m_prefix + name;
      if(ObjectFind(0, full) < 0)
      {
         ObjectCreate(0, full, OBJ_LABEL, 0, 0, 0);
         ObjectSetInteger(0, full, OBJPROP_CORNER, CORNER_LEFT_UPPER);
         ObjectSetInteger(0, full, OBJPROP_SELECTABLE, false);
         ObjectSetInteger(0, full, OBJPROP_HIDDEN, true);
         ObjectSetInteger(0, full, OBJPROP_BACK, false);
         ObjectSetString(0, full, OBJPROP_FONT, "Consolas");
      }
      ObjectSetInteger(0, full, OBJPROP_XDISTANCE, x);
      ObjectSetInteger(0, full, OBJPROP_YDISTANCE, y);
      ObjectSetInteger(0, full, OBJPROP_FONTSIZE, fontSize);
      ObjectSetInteger(0, full, OBJPROP_COLOR, clr);
      ObjectSetString(0, full, OBJPROP_TEXT, text);
   }



   void CreateRect(string name, int x, int y, int w, int h, color bg)
   {
      string full = m_prefix + name;
      if(ObjectFind(0, full) < 0)
      {
         ObjectCreate(0, full, OBJ_RECTANGLE_LABEL, 0, 0, 0);
         ObjectSetInteger(0, full, OBJPROP_CORNER, CORNER_LEFT_UPPER);
         ObjectSetInteger(0, full, OBJPROP_SELECTABLE, false);
         ObjectSetInteger(0, full, OBJPROP_HIDDEN, true);
         ObjectSetInteger(0, full, OBJPROP_BACK, false);
         ObjectSetInteger(0, full, OBJPROP_BORDER_TYPE, BORDER_FLAT);
      }
      ObjectSetInteger(0, full, OBJPROP_XDISTANCE, x);
      ObjectSetInteger(0, full, OBJPROP_YDISTANCE, y);
      ObjectSetInteger(0, full, OBJPROP_XSIZE, w);
      ObjectSetInteger(0, full, OBJPROP_YSIZE, h);
      ObjectSetInteger(0, full, OBJPROP_BGCOLOR, bg);
      ObjectSetInteger(0, full, OBJPROP_COLOR, m_accent);
   }



public:
   CDashboard(void) { m_visible = false; m_prefix = "SMC_"; m_lineHeight = 15; m_width = 380; }



   void Init(int x, int y, color bg, color text, color accent, color good, color bad)
   {
      m_x = x; m_y = y; m_bg = bg; m_text = text;
      m_accent = accent; m_good = good; m_bad = bad;
   }



   void Create()
   {
      CreateRect("BG", m_x, m_y, m_width, 560, m_bg);
      m_visible = true;
   }



   void Destroy()
   {
      int total = ObjectsTotal(0, -1, -1);
      for(int i = total - 1; i >= 0; i--)
      {
         string name = ObjectName(0, i, -1, -1);
         if(StringFind(name, m_prefix) == 0)
            ObjectDelete(0, name);
      }
      m_visible = false;
   }



   bool IsVisible() { return m_visible; }
   void SetVisible(bool v) { m_visible = v; if(!v) Destroy(); else Create(); }



   void Update(string eaStatus, string symbol, string tf, string session, double spread,
               double atr, string trend, string bos, string choch, string liqSweep,
               string ob, string fvg, string premDisc, string htfAlign, int confidence,
               string signal, int openTrades, double floatingPL, double todayPL,
               int totalTrades, double winRate, int consecWins, int consecLosses,
               double lotSize, double dailyDD, double overallDD, int remainingCap,
               string sessionF, string atrF, string spreadF, string volF)
   {
      if(!m_visible) return;
      int y = m_y + 10;
      int x = m_x + 10;



      CreateLabel("Title", x, y, "=== SMC/ICT SCALPER v3.20 ===", m_accent, 10); y += 20;
      CreateLabel("Status", x, y, "EA Status: " + eaStatus, (eaStatus == "RUNNING") ? m_good : m_bad); y += m_lineHeight;



      CreateLabel("MH", x, y, "--- MARKET ---", m_accent); y += m_lineHeight;
      CreateLabel("Sym", x, y, "Symbol: " + symbol, m_text); y += m_lineHeight;
      CreateLabel("TF",  x, y, "TF: " + tf, m_text); y += m_lineHeight;
      CreateLabel("Ses", x, y, "Session: " + session, m_text); y += m_lineHeight;
      CreateLabel("Spr", x, y, StringFormat("Spread: %.1f pts", spread), m_text); y += m_lineHeight;
      CreateLabel("Atr", x, y, StringFormat("ATR: %.5f", atr), m_text); y += m_lineHeight;
      CreateLabel("Trd", x, y, "Trend: " + trend, m_text); y += m_lineHeight;



      CreateLabel("SH", x, y, "--- SMART MONEY ---", m_accent); y += m_lineHeight;
      CreateLabel("BOS", x, y, "BOS: " + bos, m_text); y += m_lineHeight;
      CreateLabel("CHoCH", x, y, "CHoCH: " + choch, m_text); y += m_lineHeight;
      CreateLabel("Liq", x, y, "Liquidity Sweep: " + liqSweep, m_text); y += m_lineHeight;
      CreateLabel("OB",  x, y, "Order Block: " + ob, m_text); y += m_lineHeight;
      CreateLabel("FVG", x, y, "FVG: " + fvg, m_text); y += m_lineHeight;
      CreateLabel("PD",  x, y, "Premium/Discount: " + premDisc, m_text); y += m_lineHeight;
      CreateLabel("HTFa", x, y, "HTF Alignment: " + htfAlign, m_text); y += m_lineHeight;



      color confClr = (confidence >= 65) ? m_good : (confidence >= 45) ? clrOrange : m_bad;
      CreateLabel("Conf", x, y, "Confidence: " + IntegerToString(confidence) + "%", confClr, 10); y += 20;



      CreateLabel("TH", x, y, "--- TRADE ---", m_accent); y += m_lineHeight;
      CreateLabel("Sig", x, y, "Signal: " + signal, m_text); y += m_lineHeight;
      CreateLabel("Open", x, y, "Open Trades: " + IntegerToString(openTrades), m_text); y += m_lineHeight;
      color plClr = (floatingPL >= 0) ? m_good : m_bad;
      CreateLabel("FPL", x, y, StringFormat("Floating P/L: %.2f", floatingPL), plClr); y += m_lineHeight;
      CreateLabel("TP_L", x, y, StringFormat("Today's P/L: %.2f", todayPL), (todayPL >= 0) ? m_good : m_bad); y += m_lineHeight;
      CreateLabel("Tot", x, y, "Closed Today: " + IntegerToString(totalTrades), m_text); y += m_lineHeight;
      CreateLabel("WR", x, y, StringFormat("Win Rate (today): %.1f%%", winRate), m_text); y += m_lineHeight;
      CreateLabel("CW", x, y, "Consec Wins: " + IntegerToString(consecWins), m_good); y += m_lineHeight;
      CreateLabel("CL", x, y, "Consec Losses: " + IntegerToString(consecLosses), m_bad); y += m_lineHeight;



      CreateLabel("RH", x, y, "--- RISK ---", m_accent); y += m_lineHeight;
      CreateLabel("Lot", x, y, StringFormat("Risk / Trade: %.2f%%", lotSize), m_text); y += m_lineHeight;
      CreateLabel("DDD", x, y, StringFormat("Daily DD: %.2f%%", dailyDD), m_text); y += m_lineHeight;
      CreateLabel("ODD", x, y, StringFormat("Overall DD: %.2f%%", overallDD), m_text); y += m_lineHeight;
      CreateLabel("Cap", x, y, "Remaining Capacity: " + IntegerToString(remainingCap), m_text); y += m_lineHeight;



      CreateLabel("FH", x, y, "--- FILTERS ---", m_accent); y += m_lineHeight;
      CreateLabel("SF", x, y, "Session: " + sessionF, m_text); y += m_lineHeight;
      CreateLabel("AF", x, y, "ATR: " + atrF, m_text); y += m_lineHeight;
      CreateLabel("SpF", x, y, "Spread: " + spreadF, m_text); y += m_lineHeight;
      CreateLabel("VF", x, y, "Volume: " + volF, m_text); y += m_lineHeight;
   }



   void CreateButtons()
   {
      string labels[6] = {"Start EA", "Pause EA", "Close All", "Close Buys", "Close Sells", "Reset Risk Base"};
      int bw = 115, bh = 22;
      int bx = m_x + 10;
      int by = m_y + 575;
      for(int i = 0; i < 6; i++)
      {
         string name = m_prefix + "Btn" + IntegerToString(i);
         if(ObjectFind(0, name) < 0)
         {
            ObjectCreate(0, name, OBJ_BUTTON, 0, 0, 0);
            ObjectSetInteger(0, name, OBJPROP_CORNER, CORNER_LEFT_UPPER);
            ObjectSetInteger(0, name, OBJPROP_XSIZE, bw);
            ObjectSetInteger(0, name, OBJPROP_YSIZE, bh);
            ObjectSetInteger(0, name, OBJPROP_BGCOLOR, C'50,50,70');
            ObjectSetInteger(0, name, OBJPROP_COLOR, clrWhite);
            ObjectSetInteger(0, name, OBJPROP_FONTSIZE, 9);
            ObjectSetString(0, name, OBJPROP_FONT, "Arial");
            ObjectSetString(0, name, OBJPROP_TEXT, labels[i]);
         }
         int row = i / 3;
         int col = i % 3;
         ObjectSetInteger(0, name, OBJPROP_XDISTANCE, bx + col * (bw + 5));
         ObjectSetInteger(0, name, OBJPROP_YDISTANCE, by + row * (bh + 5));
      }
   }
};



//+------------------------------------------------------------------+
//| Class: Notification Manager                                      |
//+------------------------------------------------------------------+
class CNotify
{
private:
   bool m_alerts, m_push, m_email;



public:
   CNotify(void) { m_alerts = true; m_push = false; m_email = false; }
   void Init(bool alerts, bool push, bool email) { m_alerts = alerts; m_push = push; m_email = email; }



   void Send(string msg)
   {
      if(m_alerts) Alert(msg);
      if(m_push)   SendNotification(msg);
      if(m_email)  SendMail("SMC/ICT EA", msg);
   }
};



//+------------------------------------------------------------------+
//| Class: Main Expert Advisor                                       |
//+------------------------------------------------------------------+
class CSMC_EA
{
private:
   CSMCAnalyzer      m_analyzerHTF;       // H4 directional bias
   CSMCAnalyzer      m_analyzerConfirmTF; // M30 trend confirmation
   CSMCAnalyzer      m_analyzerEntry;     // M15 SMC entry and structure exit
   CRiskManager      m_risk;
   CTradeManager     m_trader;
   CDashboard        m_dash;
   CNotify           m_notify;



   int               m_logSMA20Handle;
   int               m_logSMA50Handle;
   int               m_logEMA20Handle;
   int               m_logEMA50Handle;
   int               m_logRSIHandle;
   int               m_logMACDHandle;



   string            m_symbol;
   datetime          m_lastBarTime;
   bool              m_running;
   bool              m_paused;
   SSetup            m_lastSetup;
   double            m_point;
   int               m_digits;
   datetime          m_lastTradedBarTime;
   datetime          m_lastTradeTime;
   int               m_tradesThisMinute;
   datetime          m_currentMinute;
   datetime          m_lastLoggedBuyBar;
   datetime          m_lastLoggedSellBar;
   datetime          m_lastLoggedMarketBuyBar;
   datetime          m_lastLoggedMarketSellBar;
   datetime          m_cachedATRBarTime;
   double            m_cachedATRValue;
   double            m_basketPeakProfit;
   datetime          m_lastGridTime;
   string            m_marketRegime;
   bool              m_marketBookSubscribed;
   int               m_rawTickLogHandle;
   int               m_domLogHandle;
   int               m_positionStateLogHandle;
   long              m_lastRawTickTimeMsc;
   ulong             m_lastPositionStateLogUs;
   ulong             m_positionStateRowCounter;
   ulong             m_positionStateRowsWritten;
   ulong             m_positionStateWriteFailureCount;
   string            m_rawTickSignaturesAtCursor[];
   ulong             m_domSnapshotCounter;
   ulong             m_lastDOMObservedMonotonicMs;
   string            m_lastDOMBookSignature;
   ulong             m_domDuplicateSkipCount;
   ulong             m_domSnapshotWriteCount;
   ulong             m_domSnapshotWriteFailureCount;
   string            m_dataSessionId;
   datetime          m_lastHistoryRecoveryTime;
   bool              m_tradeExecutionAllowedByMode;



   bool              m_fSession;
   bool              m_fATR;
   bool              m_fSpread;
   bool              m_fVolume;



   string            m_lastThrottleKey;
   datetime          m_lastThrottleBar;



   long              m_loggedEntryIds[];
   long              m_loggedResultIds[];
   SSetup            m_pendingEntrySetup;
   bool              m_hasPendingEntrySetup;
   ulong             m_pendingEntryOrderTicket;
   long              m_deferredOpeningPositionId;
   ulong             m_deferredOpeningDealTicket;
   ulong             m_deferredOpeningOrderTicket;
   double            m_deferredOpeningDealPrice;
   datetime          m_deferredOpeningDealTime;



   bool SelectMine(int index)
   {
      ulong ticket = PositionGetTicket(index);
      if(ticket == 0) return false;
      if(PositionGetString(POSITION_SYMBOL) != m_symbol) return false;
      return (PositionGetInteger(POSITION_MAGIC) == (long)InpMagic);
   }



   bool ReadMarketBookVolumes(double &bidVolume, double &askVolume)
   {
      bidVolume = 0.0;
      askVolume = 0.0;
      if(!m_marketBookSubscribed) return false;
      MqlBookInfo book[];
      if(!MarketBookGet(m_symbol, book) || ArraySize(book) == 0) return false;
      bool foundBid = false, foundAsk = false;
      for(int i = 0; i < ArraySize(book); i++)
      {
         if(book[i].type != BOOK_TYPE_BUY && book[i].type != BOOK_TYPE_SELL)
            continue;



         // Do not mix volume_real and integer volume: their units/semantics may differ.
         // If the broker does not provide a positive real volume for any included level,
         // mark the entire snapshot unavailable and leave the CSV fields blank.
         double volume = book[i].volume_real;
         if(!MathIsValidNumber(volume) || volume <= 0.0)
         {
            bidVolume=0.0; askVolume=0.0;
            return false;
         }
         if(book[i].type == BOOK_TYPE_BUY) { bidVolume += volume; foundBid = true; }
         else if(book[i].type == BOOK_TYPE_SELL) { askVolume += volume; foundAsk = true; }
      }
      // Only declare a snapshot valid when both sides have positive real-volume levels.
      if(!foundBid || !foundAsk) { bidVolume=0.0; askVolume=0.0; return false; }
      return true;
   }



   void LogThrottled(string key, string msg)
   {
      datetime bar = (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE);
      if(key == m_lastThrottleKey && bar == m_lastThrottleBar) return;
      m_lastThrottleKey = key;
      m_lastThrottleBar = bar;
      Print(msg);
   }



   bool IdInArray(long id, long &ids[])
   {
      if(id <= 0) return false;
      for(int i=0; i<ArraySize(ids); i++)
         if(ids[i] == id) return true;
      return false;
   }



   void RememberId(long id, long &ids[])
   {
      if(id <= 0 || IdInArray(id, ids)) return;
      int n=ArraySize(ids);
      if(ArrayResize(ids,n+1) == n+1) ids[n]=id;
   }



   bool IsManagedPositionOpenById(long positionId)
   {
      if(positionId <= 0) return false;
      for(int i=PositionsTotal()-1; i>=0; i--)
      {
         if(!SelectMine(i)) continue;
         if(PositionGetInteger(POSITION_IDENTIFIER)==positionId) return true;
      }
      return false;
   }



   bool IsStrategyTester()
   {
      return (bool)MQLInfoInteger(MQL_TESTER);
   }



   bool IsDemoTradingAccount()
   {
      return ((ENUM_ACCOUNT_TRADE_MODE)AccountInfoInteger(ACCOUNT_TRADE_MODE) == ACCOUNT_TRADE_MODE_DEMO);
   }



   int EffectiveMinConfidence()
   {
      // Demo collection relaxes the confidence threshold; spread/session/ATR entry filters remain separate.
      return (InpAIDataCollectionDemoMode ? (int)MathMin((double)InpMinConfidence,25.0) : InpMinConfidence);
   }



   bool EffectiveUseHTFTrendFilter()
   {
      // H4 bias + M30 confirmation are mandatory for this MTF collection strategy.
      // Demo collection and the legacy input switch cannot disable directional alignment.
      return true;
   }



   bool IsSignalAlignedWithMarketTrend(ENUM_SIGNAL signal)
   {
      int requiredTrend = (signal == SIGNAL_BUY ? 1 : (signal == SIGNAL_SELL ? -1 : 0));
      if(requiredTrend == 0) return false;

      int h4Bias = m_analyzerHTF.GetHTFTrend();
      if(h4Bias != requiredTrend) return false;

      int m30Trend = m_analyzerConfirmTF.GetHTFTrend();
      if(m30Trend != requiredTrend) return false;
      return true;
   }



   bool EffectiveUseVolumeFilter()
   {
      return (InpUseVolumeFilter && !InpAIDataCollectionDemoMode);
   }



   double EffectiveRiskPercent()
   {
      double requested=MathMax(0.01,MathMin(InpRiskPercentPerTrade,1.0));
      return (InpAIDataCollectionDemoMode ? MathMin(requested,0.25) : requested);
   }



   bool CanOpenNewTrade()
   {
      // In collection mode, bypass max-open, daily-trade, daily-loss and peak-DD gates
      // ONLY on Strategy Tester or an explicitly detected DEMO account.
      // Live accounts remain blocked by the separate collection-mode check in RunAnalysis.
      if(InpAIDataCollectionDemoMode && InpBypassRiskLimitsInDemoCollection)
         return (IsStrategyTester() || IsDemoTradingAccount());
      return m_risk.CanOpen();
   }



   string AILogAbsolutePath()
   {
      string root = InpAIUseCommonFiles ? TerminalInfoString(TERMINAL_COMMONDATA_PATH) + "\\Files\\"
                                        : TerminalInfoString(TERMINAL_DATA_PATH) + "\\MQL5\\Files\\";
      return root + AILogFileName();
   }



   bool TryGetAutoServerGMTOffsetSeconds(int &offsetSeconds)
   {
      offsetSeconds = 0;
      if(!InpAutoDetectServerGMTOffset || (bool)MQLInfoInteger(MQL_TESTER)) return false;
      datetime serverNow = TimeCurrent();
      datetime utcNow = TimeGMT();
      if(serverNow <= 0 || utcNow <= 0) return false;
      long rawOffset = (long)serverNow - (long)utcNow;
      int roundedOffset = (int)(MathRound((double)rawOffset / 900.0) * 900.0);
      if(MathAbs((double)(rawOffset - roundedOffset)) > 300.0 ||
         MathAbs((double)roundedOffset) > 14.0 * 3600.0) return false;
      offsetSeconds = roundedOffset;
      return true;
   }



   int EffectiveServerGMTOffsetSeconds()
   {
      int detectedOffset = 0;
      if(TryGetAutoServerGMTOffsetSeconds(detectedOffset)) return detectedOffset;
      return InpServerGMTOffset * 3600;
   }



   string ServerOffsetSourceStatus(datetime serverTime)
   {
      if((bool)MQLInfoInteger(MQL_TESTER)) return "TESTER_SERVER_TIME_UTC_UNVERIFIED";
      if(serverTime <= 0) return "SERVER_TIME_UNAVAILABLE";
      if(MathAbs((double)(TimeCurrent()-serverTime)) > 6.0*3600.0)
         return "HISTORICAL_OFFSET_NOT_VERIFIED";
      if(!InpAutoDetectServerGMTOffset) return "MANUAL_OFFSET_CONFIGURED";
      int ignoredOffset = 0;
      if(TryGetAutoServerGMTOffsetSeconds(ignoredOffset)) return "CURRENT_OFFSET_ESTIMATE";
      return "AUTO_DETECT_FAILED_FALLBACK_USED";
   }



   int ServerGMTOffsetHours()
   {
      return (int)MathRound((double)EffectiveServerGMTOffsetSeconds() / 3600.0);
   }



   double CalculateStopDistance(double atrValue)
   {
      if(InpStopLossPoints > 0)
      {
         double fixedDistance = InpStopLossPoints * m_point;
         return (MathIsValidNumber(fixedDistance) && fixedDistance > 0.0) ? fixedDistance : 0.0;
      }
      if(!MathIsValidNumber(atrValue) || atrValue <= 0.0 ||
         !MathIsValidNumber(InpATRMultiplier) || InpATRMultiplier <= 0.0)
         return 0.0;
      double distance = atrValue * InpATRMultiplier;
      if(!MathIsValidNumber(distance) || distance <= 0.0) return 0.0;
      return distance;
   }



   double CalculateTakeProfitPrice(ENUM_SIGNAL signal, double entryPrice, double stopDistance)
   {
      if((signal != SIGNAL_BUY && signal != SIGNAL_SELL) || entryPrice <= 0.0)
         return 0.0;
      double tpDistance = 0.0;
      if(InpTakeProfitPoints > 0.0)
         tpDistance = InpTakeProfitPoints * m_point;
      else if(InpUseRiskRewardTP && InpTakeProfitRR > 0.0 && stopDistance > 0.0)
         tpDistance = stopDistance * InpTakeProfitRR;
      if(!MathIsValidNumber(tpDistance) || tpDistance <= 0.0)
         return 0.0;
      double tp = (signal == SIGNAL_BUY) ? entryPrice + tpDistance : entryPrice - tpDistance;
      return NormalizeDouble(tp, m_digits);
   }



   double ReadCachedIndicatorValue(int handle, int bufferIndex, int shift)
   {
      if(handle == INVALID_HANDLE) return EMPTY_VALUE;
      double values[];
      ArraySetAsSeries(values, true);
      int copied = CopyBuffer(handle, bufferIndex, shift, 1, values);
      if(copied < 1) return EMPTY_VALUE;
      return values[0];
   }



   double GetMAValue(int handle, int shift)
   {
      return ReadCachedIndicatorValue(handle, 0, shift);
   }



   double GetRSIValue(int shift)
   {
      return ReadCachedIndicatorValue(m_logRSIHandle, 0, shift);
   }



   double GetMACDValue(int bufferIndex, int shift)
   {
      return ReadCachedIndicatorValue(m_logMACDHandle, bufferIndex, shift);
   }



   double GetVWAPValue(int shift, int count=20)
   {
      MqlRates bars[];
      ArraySetAsSeries(bars, true);
      int copied = CopyRates(m_symbol, SMC_ENTRY_TF, shift, count, bars);
      if(copied < count) return EMPTY_VALUE;
      double pv = 0.0, vol = 0.0;
      for(int i=0; i<copied; i++)
      {
         double typical = (bars[i].high + bars[i].low + bars[i].close) / 3.0;
         double v = (double)bars[i].tick_volume;
         pv += typical * v;
         vol += v;
      }
      if(vol <= 0.0) return EMPTY_VALUE;
      return pv / vol;
   }



   string EscapeCSVField(string value)
   {
      bool quote = (StringFind(value, ",") >= 0 || StringFind(value, "\"") >= 0 ||
                    StringFind(value, "\r") >= 0 || StringFind(value, "\n") >= 0);
      string escaped = "";
      for(int i=0; i<StringLen(value); i++)
      {
         string ch = StringSubstr(value, i, 1);
         if(ch == "\"") escaped += "\"\"";
         else escaped += ch;
      }
      if(quote) return "\"" + escaped + "\"";
      return escaped;
   }



   bool WriteCSVRow(int handle, string &fields[])
   {
      string line = "";
      for(int i=0; i<ArraySize(fields); i++)
      {
         if(i > 0) line += ",";
         line += EscapeCSVField(fields[i]);
      }
      line += "\r\n";
      ResetLastError();
      uint written = FileWriteString(handle, line);
      return (written == (uint)StringLen(line));
   }



   void AddCSVField(string &fields[], int &count, string value)
   {
      if(count < ArraySize(fields)) fields[count] = value;
      count++;
   }



   // Schema v9 uses 87 columns and records H4 bias plus M30 confirmation; server time remains canonical.
   // The default common filename is separated by symbol/timeframe/magic. Use only one logger instance per combination.
   string AILogFileName()
   {
      // The default filename is expanded to avoid mixing symbols/timeframes/magic numbers.
      // Map legacy default filenames to a fresh v9 file; never append the new schema to old v7/v8 CSVs.
      if(InpAILogFile=="SMC_AI_training_v7.csv" ||
         InpAILogFile=="SMC_AI_training_v8_structure_exit.csv" ||
         InpAILogFile=="SMC_AI_training_v9_mtf_entry.csv")
         return "SMC_AI_training_v9_mtf_entry_"+m_symbol+"_H4_M30_"+EnumToString(SMC_ENTRY_TF)+"_M"+(string)InpMagic+".csv";
      return InpAILogFile;
   }
   int AILogLocationFlag() { return InpAIUseCommonFiles ? FILE_COMMON : 0; }



   bool OpenAILogFile(int &handle)
   {
      if(!InpEnableAILogging) return false;
      if((bool)MQLInfoInteger(MQL_OPTIMIZATION))
      {
         Print("AI logger: disabled during optimization to avoid concurrent/corrupted CSV writes. Run a single backtest for data collection.");
         return false;
      }
      int locationFlag=AILogLocationFlag();
      string logFileName=AILogFileName();
      ResetLastError();
      handle = FileOpen(logFileName, FILE_READ|FILE_WRITE|FILE_CSV|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag, ',');
      if(handle == INVALID_HANDLE)
      {
         Print("AI logger: cannot open ", logFileName, ". Error=", GetLastError());
         return false;
      }



      string headers[87] = {
         "event_type","timestamp_utc","bar_time_utc","symbol","timeframe","direction",
         "confidence","bos","choch","liquidity_sweep","order_block","fvg","premium_discount","htf_align","htf_trend",
         "open","high","low","close","tick_volume","real_volume","spread_points","bid","ask",
         "sma_20","sma_50","ema_20","ema_50","rsi_14","macd_main","macd_signal","atr_14","vwap_20_tickvol",
         "entry_price","stop_loss","take_profit","position_id","net_pnl","outcome",
         "future_return_1","future_return_5","target_1","target_5","label_status","order_book_bid_volume","order_book_ask_volume","trade_count",
         "decision_time_utc","decision_time_server","decision_bar_time_utc","decision_bar_time_server",
         "feature_bar_open_utc","feature_bar_open_server","feature_shift","features_valid","raw_confidence",
         "filters_pass","confidence_pass","setup_eligible",
         "htf_filter_enabled","htf_filter_pass","spread_filter_enabled","spread_filter_pass",
         "atr_filter_enabled","atr_filter_pass","session_filter_enabled","session_filter_pass",
         "volume_filter_enabled","volume_filter_pass","setup_reason","market_regime",
         "exit_reason","exit_price","exit_time_utc","exit_time_server",
         "position_open_time_utc","position_open_time_server","decision_price","server_utc_offset_seconds",
         "deal_ticket","htf_bar_open_utc","htf_bar_open_server",
         "order_ticket","entry_link_status","utc_conversion_status",
         "confirm_timeframe","confirm_trend"
      };



      if(FileSize(handle) == 0)
      {
         if(!WriteCSVRow(handle, headers))
         {
            Print("AI logger ERROR: failed to write v8 CSV header. Error=", GetLastError());
            FileClose(handle);
            handle = INVALID_HANDLE;
            return false;
         }
         FileFlush(handle);
      }
      else
      {
         // Validate the raw first line so both missing and extra columns are detected reliably.
         FileClose(handle);
         handle = INVALID_HANDLE;
         int headerHandle = FileOpen(logFileName, FILE_READ|FILE_TXT|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag);
         if(headerHandle == INVALID_HANDLE)
         {
            Print("AI logger ERROR: cannot validate header for ", logFileName, ". Error=", GetLastError());
            return false;
         }
         string actualHeaderLine = FileReadString(headerHandle);
         StringReplace(actualHeaderLine, "\r", "");
         FileClose(headerHandle);
         string expectedHeaderLine = "";
         for(int i=0; i<ArraySize(headers); i++)
         {
            if(i > 0) expectedHeaderLine += ",";
            expectedHeaderLine += headers[i];
         }
         if(actualHeaderLine != expectedHeaderLine)
         {
            Print("AI logger ERROR: schema mismatch in ", logFileName,
                  ". Choose a new empty file for this schema; old files are not rewritten.");
            return false;
         }
         handle = FileOpen(logFileName, FILE_READ|FILE_WRITE|FILE_CSV|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag, ',');
         if(handle == INVALID_HANDLE)
         {
            Print("AI logger ERROR: cannot reopen ", logFileName, ". Error=", GetLastError());
            return false;
         }
      }
      FileSeek(handle, 0, SEEK_END);
      return true;
   }



   string SignalText(ENUM_SIGNAL sig)
   {
      if(sig == SIGNAL_BUY) return "BUY";
      if(sig == SIGNAL_SELL) return "SELL";
      return "NONE";
   }



   string NumCSV(double value, int digits=8)
   {
      if(value == EMPTY_VALUE || !MathIsValidNumber(value)) return "";
      return DoubleToString(value, digits);
   }



   bool IsUsableNumber(double value)
   {
      return (value != EMPTY_VALUE && MathIsValidNumber(value));
   }



   string RawTickLogFileName()
   {
      if(InpAIRawTickFile == "SMC_AI_ticks_v1.csv")
         return "SMC_AI_ticks_v1_" + m_symbol + "_M" + (string)InpMagic + ".csv";
      return InpAIRawTickFile;
   }



   string DOMLogFileName()
   {
      // Older chart presets may keep v1/v2 input values. Never append the compact
      // one-row schema to a legacy long-format file; use a distinct v3 filename.
      if(InpAIDOMFile == "SMC_AI_dom_levels_v1.csv" ||
         InpAIDOMFile == "SMC_AI_dom_levels_v2.csv" ||
         InpAIDOMFile == "SMC_AI_dom_snapshots_v3.csv")
         return "SMC_AI_dom_snapshots_v3_" + m_symbol + "_M" + (string)InpMagic + ".csv";
      return InpAIDOMFile;
   }



string PositionStateLogFileName()
{
   // Always create a distinct v5 file with MTF trend features.
   // Preserve all existing v1-v4 datasets unchanged.
   if(InpAIPositionStateFile == "SMC_AI_position_state_v1.csv" ||
      InpAIPositionStateFile == "SMC_AI_position_state_v2.csv" ||
      InpAIPositionStateFile == "SMC_AI_position_state_v3.csv" ||
      InpAIPositionStateFile == "SMC_AI_position_state_v4.csv" ||
      InpAIPositionStateFile == "SMC_AI_position_state_v5.csv")
   {
      return "SMC_AI_position_state_v5_" + m_symbol + "_H4_M30_" +
             EnumToString(SMC_ENTRY_TF) + "_M" + (string)InpMagic + ".csv";
   }



   return InpAIPositionStateFile;
}



   string AuxLogAbsolutePath(string fileName)
   {
      string root = InpAIUseCommonFiles ? TerminalInfoString(TERMINAL_COMMONDATA_PATH) + "\\Files\\"
                                        : TerminalInfoString(TERMINAL_DATA_PATH) + "\\MQL5\\Files\\";
      return root + fileName;
   }



   bool OpenAuxCSV(string fileName, string &headers[], int &handle)
   {
      handle = INVALID_HANDLE;
      int locationFlag = AILogLocationFlag();
      ResetLastError();
      handle = FileOpen(fileName, FILE_READ|FILE_WRITE|FILE_CSV|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag, ',');
      if(handle == INVALID_HANDLE)
      {
         Print("AI auxiliary logger ERROR: cannot open ", fileName, ". Error=", GetLastError());
         return false;
      }



      string expectedHeader = "";
      for(int i=0; i<ArraySize(headers); i++)
      {
         if(i > 0) expectedHeader += ",";
         expectedHeader += headers[i];
      }



      if(FileSize(handle) == 0)
      {
         if(!WriteCSVRow(handle, headers))
         {
            Print("AI auxiliary logger ERROR: header write failed for ", fileName,
                  ". Error=", GetLastError());
            FileClose(handle);
            handle = INVALID_HANDLE;
            return false;
         }
         FileFlush(handle);
      }
      else
      {
         FileClose(handle);
         handle = INVALID_HANDLE;
         int checkHandle = FileOpen(fileName, FILE_READ|FILE_TXT|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag);
         if(checkHandle == INVALID_HANDLE)
         {
            Print("AI auxiliary logger ERROR: cannot validate header for ", fileName,
                  ". Error=", GetLastError());
            return false;
         }
         string actualHeader = FileReadString(checkHandle);
         StringReplace(actualHeader, "\r", "");
         FileClose(checkHandle);
         if(actualHeader != expectedHeader)
         {
            Print("AI auxiliary logger ERROR: schema mismatch in ", fileName,
                  ". Use a new filename for this logger schema; existing data was not changed.");
            return false;
         }
         handle = FileOpen(fileName, FILE_READ|FILE_WRITE|FILE_CSV|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag, ',');
         if(handle == INVALID_HANDLE)
         {
            Print("AI auxiliary logger ERROR: cannot reopen ", fileName,
                  ". Error=", GetLastError());
            return false;
         }
      }
      FileSeek(handle, 0, SEEK_END);
      return true;
   }



   // Sum commission and deal fees linked to this position, using only deals executed
   // at or before the snapshot tick. This prevents a later closing commission/fee from
   // leaking into an earlier open-position snapshot. Some brokers post account-level
   // commission entries without a position ID; those cannot be attributed here.
   bool ReadPositionCostsAtSnapshot(long positionId, long snapshotTimeMsc,
                                    double &commissionTotal, double &feeTotal,
                                    int &linkedDealCount, string &historyStatus)
   {
      commissionTotal = 0.0;
      feeTotal = 0.0;
      linkedDealCount = 0;
      historyStatus = "HISTORY_SELECT_FAILED";



      if(positionId <= 0 || snapshotTimeMsc <= 0) return false;
      ResetLastError();
      if(!HistorySelectByPosition((ulong)positionId))
      {
         historyStatus = "HISTORY_SELECT_FAILED";
         return false;
      }



      int total = HistoryDealsTotal();
      for(int i = 0; i < total; i++)
      {
         ulong dealTicket = HistoryDealGetTicket(i);
         if(dealTicket == 0) continue;
         if((long)HistoryDealGetInteger(dealTicket, DEAL_POSITION_ID) != positionId) continue;
         if(HistoryDealGetString(dealTicket, DEAL_SYMBOL) != m_symbol) continue;



         long dealTimeMsc = HistoryDealGetInteger(dealTicket, DEAL_TIME_MSC);
         if(dealTimeMsc <= 0 || dealTimeMsc > snapshotTimeMsc) continue;



         double dealCommission = HistoryDealGetDouble(dealTicket, DEAL_COMMISSION);
         double dealFee = HistoryDealGetDouble(dealTicket, DEAL_FEE);
         if(!MathIsValidNumber(dealCommission) || !MathIsValidNumber(dealFee))
         {
            // Do not expose a partial sum as if it were a complete cost figure.
            commissionTotal = 0.0;
            feeTotal = 0.0;
            linkedDealCount = 0;
            historyStatus = "DEAL_COST_VALUE_INVALID";
            return false;
         }



         commissionTotal += dealCommission;
         feeTotal += dealFee;
         linkedDealCount++;
      }



      historyStatus = (linkedDealCount > 0 ? "LINKED_DEAL_HISTORY_OK" : "NO_LINKED_DEALS_AT_SNAPSHOT");
      return true;
   }



   // Logs only the information known at the actual snapshot time. Future outcomes are
   // deliberately NOT written here; an offline labeler adds them after the future unfolds.
   // Sampling is throttled per position, but an active opposite-structure exit forces a final decision snapshot.
   void LogOpenPositionStates()
   {
      if(!InpEnableAILogging || !InpEnablePositionStateLogging ||
         (bool)MQLInfoInteger(MQL_OPTIMIZATION) ||
         m_positionStateLogHandle == INVALID_HANDLE)
         return;



      int intervalSec = InpPositionStateIntervalSec;
      if(intervalSec < 1) intervalSec = 1;
      ulong nowUs = GetMicrosecondCount();
      ulong intervalUs = (ulong)intervalSec * 1000000;



      MqlTick tick;
      ZeroMemory(tick);
      if(!SymbolInfoTick(m_symbol, tick) || tick.time_msc <= 0 ||
         tick.bid <= 0.0 || tick.ask < tick.bid)
         return;



      datetime snapshotServer = (datetime)(tick.time_msc / 1000);
      if(snapshotServer <= 0) snapshotServer = TimeCurrent();
      int offsetSeconds = EffectiveServerGMTOffsetSeconds();
      string snapshotUTC = UtcString(snapshotServer, offsetSeconds);
      string utcStatus = ServerOffsetSourceStatus(snapshotServer);
      double spreadPoints = (m_point > 0.0 ? (tick.ask - tick.bid) / m_point : EMPTY_VALUE);



      // Features are taken from the last fully closed SMC_ENTRY_TF candle (shift=1),
      // not from an incomplete future candle. Current Bid/Ask and P/L remain snapshot-time values.
      MqlRates featureBars[];
      ArraySetAsSeries(featureBars, true);
      int copiedBars = CopyRates(m_symbol, SMC_ENTRY_TF, 1, 1, featureBars);
      bool haveFeatureBar = (copiedBars == 1);
      datetime featureBarTime = (haveFeatureBar ? featureBars[0].time : 0);
      string featureBarServer = ServerTimeString(featureBarTime);
      string featureBarUTC = UtcString(featureBarTime, offsetSeconds);
      string featureOpen = (haveFeatureBar ? NumCSV(featureBars[0].open, m_digits) : "");
      string featureHigh = (haveFeatureBar ? NumCSV(featureBars[0].high, m_digits) : "");
      string featureLow = (haveFeatureBar ? NumCSV(featureBars[0].low, m_digits) : "");
      string featureClose = (haveFeatureBar ? NumCSV(featureBars[0].close, m_digits) : "");
      string featureTickVolume = (haveFeatureBar ? (string)featureBars[0].tick_volume : "");
      string featureRealVolume = (haveFeatureBar ? NumCSV((double)featureBars[0].real_volume, 0) : "");
      string featureShiftText = (haveFeatureBar ? "1" : "");
      double featureVWAP20 = (haveFeatureBar ? GetVWAPValue(1, 20) : EMPTY_VALUE);
      string featureVWAP20Text = NumCSV(featureVWAP20, m_digits);
      string atrText = NumCSV(m_analyzerEntry.GetATR(1), m_digits);
      string rsiText = NumCSV(GetRSIValue(1), 5);
      string macdMainText = NumCSV(GetMACDValue(0, 1), 10);
      string macdSignalText = NumCSV(GetMACDValue(1, 1), 10);
      string sma20Text = NumCSV(GetMAValue(m_logSMA20Handle, 1), m_digits);
      string sma50Text = NumCSV(GetMAValue(m_logSMA50Handle, 1), m_digits);
      string ema20Text = NumCSV(GetMAValue(m_logEMA20Handle, 1), m_digits);
      string ema50Text = NumCSV(GetMAValue(m_logEMA50Handle, 1), m_digits);
      string accountCurrency = AccountInfoString(ACCOUNT_CURRENCY);
      // These account-level values are repeated on each position row to preserve snapshot context.
      double accountMarginUsed = AccountInfoDouble(ACCOUNT_MARGIN);
      double accountFreeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
      double accountMarginLevel = AccountInfoDouble(ACCOUNT_MARGIN_LEVEL);
      long accountLeverage = AccountInfoInteger(ACCOUNT_LEVERAGE);

      // Capture confirmed opposite-structure evidence at this snapshot time.
      // The state logger runs before ManageStructureExits(), so the final decision row is retained.
      bool snapBearishCHoCH=(InpUseStructureOnlyExit && InpExitOnOppositeCHoCH && m_analyzerEntry.DetectCHoCH(false));
      bool snapBullishCHoCH=(InpUseStructureOnlyExit && InpExitOnOppositeCHoCH && m_analyzerEntry.DetectCHoCH(true));
      bool snapBearishBOS=(InpUseStructureOnlyExit && InpExitOnOppositeBOS && m_analyzerEntry.DetectBOS(false));
      bool snapBullishBOS=(InpUseStructureOnlyExit && InpExitOnOppositeBOS && m_analyzerEntry.DetectBOS(true));
      bool forceExitSnapshot =
         (CountManagedPositions(1)>0 && (snapBearishCHoCH || snapBearishBOS)) ||
         (CountManagedPositions(-1)>0 && (snapBullishCHoCH || snapBullishBOS));
      if(!forceExitSnapshot && m_lastPositionStateLogUs > 0 && nowUs >= m_lastPositionStateLogUs &&
         (nowUs - m_lastPositionStateLogUs) < intervalUs)
         return;



      int wroteThisPass = 0;
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket == 0) continue; // PositionGetTicket selects the position for PositionGet* calls.
         if(PositionGetString(POSITION_SYMBOL) != m_symbol) continue;
         if(PositionGetInteger(POSITION_MAGIC) != (long)InpMagic) continue;



         long positionId = (long)PositionGetInteger(POSITION_IDENTIFIER);
         if(positionId <= 0) continue;
         ENUM_POSITION_TYPE positionType = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE);
         bool isBuy = (positionType == POSITION_TYPE_BUY);
         string direction = (isBuy ? "BUY" : "SELL");
         bool oppositeCHoCH = (isBuy ? snapBearishCHoCH : snapBullishCHoCH);
         bool oppositeBOS = (isBuy ? snapBearishBOS : snapBullishBOS);
         string structureExitSignal = oppositeCHoCH ? "OPPOSITE_CHOCH" :
                                      (oppositeBOS ? "OPPOSITE_BOS" : "NONE");
         string exitPolicy = (InpUseStructureOnlyExit ? "STRUCTURE_ONLY" : "LEGACY_TRAILING");
         double volume = PositionGetDouble(POSITION_VOLUME);
         datetime openTime = (datetime)PositionGetInteger(POSITION_TIME);
         long ageSeconds = (long)(snapshotServer - openTime);
         if(ageSeconds < 0) ageSeconds = 0;
         double entryPrice = PositionGetDouble(POSITION_PRICE_OPEN);
         double stopLoss = PositionGetDouble(POSITION_SL);
         double takeProfit = PositionGetDouble(POSITION_TP);
         double markPrice = (isBuy ? tick.bid : tick.ask); // executable-side quote for closing
         double floatingProfit = PositionGetDouble(POSITION_PROFIT);
         double floatingSwap = PositionGetDouble(POSITION_SWAP);



         // Position-linked commission/fees known at this exact tick time only.
         double commissionCumulative = 0.0;
         double dealFeeCumulative = 0.0;
         int linkedDealCount = 0;
         string commissionHistoryStatus = "HISTORY_SELECT_FAILED";
         bool commissionHistoryOK = ReadPositionCostsAtSnapshot(positionId, (long)tick.time_msc,
                                                                commissionCumulative, dealFeeCumulative,
                                                                linkedDealCount, commissionHistoryStatus);
         bool commissionValuesKnown = (commissionHistoryOK && linkedDealCount > 0);



         // OrderCalcMargin is a standalone estimate for a new order of this size; it does
         // NOT allocate the account's already-reserved margin to this existing position.
         double positionMarginEstimate = 0.0;
         bool positionMarginCalcOK = false;
         ENUM_ORDER_TYPE marginOrderType = (isBuy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL);
         double marginCalcPrice = (isBuy ? tick.ask : tick.bid);
         if(volume > 0.0 && marginCalcPrice > 0.0)
            positionMarginCalcOK = OrderCalcMargin(marginOrderType, m_symbol, volume,
                                                   marginCalcPrice, positionMarginEstimate);
         string marginEstimateStatus = (positionMarginCalcOK ?
                                        "STANDALONE_ESTIMATE_EXCLUDES_EXISTING_POSITIONS" :
                                        "ORDER_CALC_MARGIN_FAILED");
         double floatingNetEstimate = (commissionValuesKnown ?
                                        floatingProfit + floatingSwap + commissionCumulative + dealFeeCumulative :
                                        EMPTY_VALUE);



         double pointsFromEntry = EMPTY_VALUE;
         if(m_point > 0.0 && entryPrice > 0.0 && markPrice > 0.0)
            pointsFromEntry = (isBuy ? (markPrice - entryPrice) : (entryPrice - markPrice)) / m_point;



         ulong nextRowId = m_positionStateRowCounter + 1;
         string fields[64];
         int n = 0;
         AddCSVField(fields,n,m_dataSessionId);
         AddCSVField(fields,n,(string)nextRowId);
         AddCSVField(fields,n,(string)tick.time_msc);
         AddCSVField(fields,n,ServerTimeString(snapshotServer));
         AddCSVField(fields,n,snapshotUTC);
         AddCSVField(fields,n,utcStatus);
         AddCSVField(fields,n,m_symbol);
         AddCSVField(fields,n,(string)positionId);
         AddCSVField(fields,n,(string)ticket);
         AddCSVField(fields,n,(string)PositionGetInteger(POSITION_MAGIC));
         AddCSVField(fields,n,direction);
         AddCSVField(fields,n,NumCSV(volume, 4));
         AddCSVField(fields,n,ServerTimeString(openTime));
         AddCSVField(fields,n,UtcString(openTime, offsetSeconds));
         AddCSVField(fields,n,(string)ageSeconds);
         AddCSVField(fields,n,NumCSV(entryPrice, m_digits));
         AddCSVField(fields,n,NumCSV(tick.bid, m_digits));
         AddCSVField(fields,n,NumCSV(tick.ask, m_digits));
         AddCSVField(fields,n,NumCSV(markPrice, m_digits));
         AddCSVField(fields,n,(stopLoss > 0.0 ? NumCSV(stopLoss, m_digits) : ""));
         AddCSVField(fields,n,(takeProfit > 0.0 ? NumCSV(takeProfit, m_digits) : ""));
         AddCSVField(fields,n,NumCSV(spreadPoints, 3));
         AddCSVField(fields,n,NumCSV(floatingProfit, 2));
         AddCSVField(fields,n,NumCSV(floatingSwap, 2));
         AddCSVField(fields,n,NumCSV(floatingProfit + floatingSwap, 2));
         AddCSVField(fields,n,accountCurrency);
         AddCSVField(fields,n,NumCSV(pointsFromEntry, 2));
         AddCSVField(fields,n,atrText);
         AddCSVField(fields,n,rsiText);
         AddCSVField(fields,n,macdMainText);
         AddCSVField(fields,n,macdSignalText);
         AddCSVField(fields,n,sma20Text);
         AddCSVField(fields,n,sma50Text);
         AddCSVField(fields,n,ema20Text);
         AddCSVField(fields,n,ema50Text);
         AddCSVField(fields,n,featureBarServer);
         AddCSVField(fields,n,featureBarUTC);
         AddCSVField(fields,n,featureOpen);
         AddCSVField(fields,n,featureHigh);
         AddCSVField(fields,n,featureLow);
         AddCSVField(fields,n,featureClose);
         AddCSVField(fields,n,featureTickVolume);
         AddCSVField(fields,n,featureRealVolume);
         AddCSVField(fields,n,featureVWAP20Text);
         AddCSVField(fields,n,featureShiftText);
         AddCSVField(fields,n,m_marketRegime);
         AddCSVField(fields,n,exitPolicy);
         AddCSVField(fields,n,(oppositeCHoCH ? "1" : "0"));
         AddCSVField(fields,n,(oppositeBOS ? "1" : "0"));
         AddCSVField(fields,n,structureExitSignal);
         AddCSVField(fields,n,"PENDING_OFFLINE_LABELING");
         AddCSVField(fields,n,(commissionValuesKnown ? NumCSV(commissionCumulative, 2) : ""));
         AddCSVField(fields,n,(commissionValuesKnown ? NumCSV(dealFeeCumulative, 2) : ""));
         AddCSVField(fields,n,(string)linkedDealCount);
         AddCSVField(fields,n,commissionHistoryStatus);
         AddCSVField(fields,n,NumCSV(accountMarginUsed, 2));
         AddCSVField(fields,n,NumCSV(accountFreeMargin, 2));
         AddCSVField(fields,n,NumCSV(accountMarginLevel, 2));
         AddCSVField(fields,n,(string)accountLeverage);
         AddCSVField(fields,n,(positionMarginCalcOK ? NumCSV(positionMarginEstimate, 2) : ""));
         AddCSVField(fields,n,marginEstimateStatus);
         AddCSVField(fields,n,(commissionValuesKnown ? NumCSV(floatingNetEstimate, 2) : ""));
         AddCSVField(fields,n,IntegerToString(m_analyzerHTF.GetHTFTrend()));
         AddCSVField(fields,n,IntegerToString(m_analyzerConfirmTF.GetHTFTrend()));



         if(n != ArraySize(fields))
         {
            m_positionStateWriteFailureCount++;
            Print("AI position-state logger ERROR: internal column-count mismatch; fields=",n,
                  " expected=",ArraySize(fields),". No row written.");
            continue;
         }
         if(!WriteCSVRow(m_positionStateLogHandle, fields))
         {
            m_positionStateWriteFailureCount++;
            Print("AI position-state logger ERROR: row write failed for position_id=",positionId,
                  ". Error=",GetLastError());
            continue;
         }
         m_positionStateRowCounter = nextRowId;
         m_positionStateRowsWritten++;
         wroteThisPass++;
      }



      if(wroteThisPass > 0) FileFlush(m_positionStateLogHandle);
      m_lastPositionStateLogUs = nowUs;
   }



   string TickSignature(MqlTick &tick)
   {
      return (string)tick.time_msc + "|" + DoubleToString(tick.bid, 10) + "|" +
             DoubleToString(tick.ask, 10) + "|" + DoubleToString(tick.last, 10) + "|" +
             (string)tick.volume + "|" + DoubleToString(tick.volume_real, 10) + "|" + (string)tick.flags;
   }



   bool TickSignatureSeen(string signature)
   {
      for(int i=0; i<ArraySize(m_rawTickSignaturesAtCursor); i++)
         if(m_rawTickSignaturesAtCursor[i] == signature) return true;
      return false;
   }



   void RememberTickSignature(string signature)
   {
      int count = ArraySize(m_rawTickSignaturesAtCursor);
      if(ArrayResize(m_rawTickSignaturesAtCursor, count+1) == count+1)
         m_rawTickSignaturesAtCursor[count] = signature;
   }



   bool WriteRawTick(MqlTick &tick)
   {
      if(m_rawTickLogHandle == INVALID_HANDLE) return false;
      datetime tickServerTime = (datetime)(tick.time_msc / 1000);
      int offsetSeconds = EffectiveServerGMTOffsetSeconds();
      string utcStatus = ServerOffsetSourceStatus(tickServerTime);
      string utcText = UtcString(tickServerTime, offsetSeconds);
      double pointSize = SymbolInfoDouble(m_symbol, SYMBOL_POINT);
      string spreadText = (tick.bid > 0.0 && tick.ask >= tick.bid && pointSize > 0.0)
                          ? NumCSV((tick.ask-tick.bid)/pointSize, 5) : "";
      string fields[13];
      int n = 0;
      AddCSVField(fields,n,m_dataSessionId);
      AddCSVField(fields,n,(string)tick.time_msc);
      AddCSVField(fields,n,ServerTimeString(tickServerTime));
      AddCSVField(fields,n,utcText);
      AddCSVField(fields,n,m_symbol);
      AddCSVField(fields,n,NumCSV(tick.bid,m_digits));
      AddCSVField(fields,n,NumCSV(tick.ask,m_digits));
      AddCSVField(fields,n,NumCSV(tick.last,m_digits));
      AddCSVField(fields,n,(string)tick.volume);
      AddCSVField(fields,n,NumCSV(tick.volume_real,8));
      AddCSVField(fields,n,(string)tick.flags);
      AddCSVField(fields,n,spreadText);
      AddCSVField(fields,n,utcStatus);
      if(n != ArraySize(fields)) return false;
      ulong beforeSize = FileSize(m_rawTickLogHandle);
      bool ok = WriteCSVRow(m_rawTickLogHandle, fields);
      if(ok && FileSize(m_rawTickLogHandle) > beforeSize) return true;
      Print("AI raw-tick logger ERROR: failed writing tick time_msc=", tick.time_msc,
            ". Error=", GetLastError());
      return false;
   }



   void CollectRawTicks()
   {
      if(!InpEnableAILogging || !InpEnableRawTickLogging ||
         (bool)MQLInfoInteger(MQL_OPTIMIZATION) || m_rawTickLogHandle == INVALID_HANDLE) return;
      int batchSize = 2000;
      if(InpRawTickBatchSize > 0) batchSize = InpRawTickBatchSize;
      if(batchSize > 10000) batchSize = 10000;
      ulong fromMsc = (m_lastRawTickTimeMsc > 0 ? (ulong)m_lastRawTickTimeMsc : 0);
      if(m_lastRawTickTimeMsc <= 0 && ArraySize(m_rawTickSignaturesAtCursor) == 0)
      {
         // If the symbol had no quote at initialization, prime from the latest quote now.
         // This avoids accidentally logging a large historical tick batch as if it were live collection.
         MqlTick latestTick;
         ZeroMemory(latestTick);
         if(SymbolInfoTick(m_symbol, latestTick) && latestTick.time_msc > 0)
         {
            m_lastRawTickTimeMsc = latestTick.time_msc;
            RememberTickSignature(TickSignature(latestTick));
         }
         return;
      }
      MqlTick ticks[];
      ResetLastError();
      int copied = CopyTicks(m_symbol, ticks, COPY_TICKS_ALL, fromMsc, (uint)batchSize);
      if(copied < 0)
      {
         Print("AI raw-tick logger WARNING: CopyTicks failed. Error=", GetLastError());
         return;
      }
      if(copied == 0) return;



      int writtenCount = 0;
      for(int i=0; i<copied; i++)
      {
         MqlTick tick = ticks[i];
         if(tick.time_msc == 0 || tick.time_msc < m_lastRawTickTimeMsc) continue;
         string signature = TickSignature(tick);
         if(tick.time_msc == m_lastRawTickTimeMsc && TickSignatureSeen(signature)) continue;
         if(!WriteRawTick(tick)) return; // Keep cursor at the last successfully written tick.
         if(tick.time_msc > m_lastRawTickTimeMsc)
         {
            m_lastRawTickTimeMsc = tick.time_msc;
            ArrayResize(m_rawTickSignaturesAtCursor, 0);
         }
         RememberTickSignature(signature);
         writtenCount++;
      }
      if(writtenCount > 0) FileFlush(m_rawTickLogHandle);
      if(copied >= batchSize)
         Print("AI raw-tick logger INFO: reached batch limit (", batchSize,
               "); additional ticks will be retrieved on following OnTick events if available.");
   }



   string BookTypeText(ENUM_BOOK_TYPE type)
   {
      if(type == BOOK_TYPE_BUY) return "BUY_LIMIT";
      if(type == BOOK_TYPE_SELL) return "SELL_LIMIT";
      if(type == BOOK_TYPE_BUY_MARKET) return "BUY_MARKET";
      if(type == BOOK_TYPE_SELL_MARKET) return "SELL_MARKET";
      return "UNKNOWN";
   }



   string BookSideText(ENUM_BOOK_TYPE type)
   {
      if(type == BOOK_TYPE_BUY || type == BOOK_TYPE_BUY_MARKET) return "BID";
      if(type == BOOK_TYPE_SELL || type == BOOK_TYPE_SELL_MARKET) return "ASK";
      return "UNKNOWN";
   }



   string DOMBookSignature(MqlBookInfo &book[])
   {
      // Signature follows the values written to CSV. Price precision is normalized to
      // the symbol digits, while real volume uses the same 8-decimal precision as output.
      // Array order is retained because level_index records the book as supplied by MT5.
      string signature = IntegerToString(ArraySize(book));
      for(int i=0; i<ArraySize(book); i++)
      {
         signature += "|" + IntegerToString((int)book[i].type);
         signature += "|" + DoubleToString(book[i].price, m_digits);
         signature += "|" + (string)book[i].volume;
         signature += "|" + DoubleToString(book[i].volume_real, 8);
      }
      return signature;
   }



   bool LogDOMSnapshot()
   {
      if(!InpEnableAILogging || !InpEnableDOMLevelLogging ||
         (bool)MQLInfoInteger(MQL_OPTIMIZATION) || m_domLogHandle == INVALID_HANDLE ||
         !m_marketBookSubscribed) return false;



      MqlBookInfo book[];
      ResetLastError();
      if(!MarketBookGet(m_symbol, book) || ArraySize(book) == 0) return false;



      // OnBookEvent can fire even when the visible book we read is unchanged. Do not
      // manufacture new observations from an identical book; it bloats CSV and can bias
      // downstream training toward a repeated state.
      string bookSignature = DOMBookSignature(book);
      if(m_lastDOMBookSignature != "" && bookSignature == m_lastDOMBookSignature)
      {
         m_domDuplicateSkipCount++;
         return false;
      }



      ulong monotonicMs = GetMicrosecondCount()/1000;
      if(InpDOMMinIntervalMs > 0 && m_lastDOMObservedMonotonicMs > 0 &&
         monotonicMs >= m_lastDOMObservedMonotonicMs &&
         monotonicMs - m_lastDOMObservedMonotonicMs < (ulong)InpDOMMinIntervalMs)
         return false;



      MqlTick quote;
      ZeroMemory(quote);
      bool quoteOK = SymbolInfoTick(m_symbol, quote) && quote.time_msc > 0;
      datetime observedServer = TimeCurrent();
      int offsetSeconds = EffectiveServerGMTOffsetSeconds();
      string offsetStatus = ServerOffsetSourceStatus(observedServer);
      string observedUTC = UtcString(observedServer, offsetSeconds);



      // Keep time_msc raw so it can be joined exactly to the raw-tick CSV. In MT5
      // server feeds, interpreting this raw value as UTC directly can shift it by the
      // broker offset. The separate readable server/UTC fields make the conversion
      // explicit and keep estimated UTC separate from the source timestamp.
      datetime referenceTickServer = 0;
      string referenceTickServerText = "";
      string referenceTickUTC = "";
      string referenceTickMsc = "";
      if(quoteOK)
      {
         referenceTickMsc = (string)quote.time_msc;
         referenceTickServer = (datetime)(quote.time_msc / 1000);
         referenceTickServerText = ServerTimeString(referenceTickServer);
         referenceTickUTC = UtcString(referenceTickServer, offsetSeconds);
      }



      ulong nextSnapshotId = m_domSnapshotCounter + 1;
      int levelCount = ArraySize(book);



      // Compact, lossless representation: one CSV row per snapshot. Every level is
      // preserved in array order as index|book_type|side|price|volume|volume_real;
      // semicolons separate levels. This avoids repeating snapshot metadata 20 times.
      string levelsCompact = "";
      for(int i=0; i<levelCount; i++)
      {
         if(i > 0) levelsCompact += ";";
         levelsCompact += IntegerToString(i);
         levelsCompact += "|" + BookTypeText(book[i].type);
         levelsCompact += "|" + BookSideText(book[i].type);
         levelsCompact += "|" + NumCSV(book[i].price,m_digits);
         levelsCompact += "|" + (string)book[i].volume;
         levelsCompact += "|" + NumCSV(book[i].volume_real,8);
      }



      string fields[13];
      int n = 0;
      AddCSVField(fields,n,m_dataSessionId);
      AddCSVField(fields,n,(string)nextSnapshotId);
      AddCSVField(fields,n,ServerTimeString(observedServer));
      AddCSVField(fields,n,observedUTC);
      AddCSVField(fields,n,(string)monotonicMs);
      AddCSVField(fields,n,referenceTickMsc);
      AddCSVField(fields,n,referenceTickServerText);
      AddCSVField(fields,n,referenceTickUTC);
      AddCSVField(fields,n,m_symbol);
      AddCSVField(fields,n,IntegerToString(levelCount));
      AddCSVField(fields,n,offsetStatus);
      AddCSVField(fields,n,ServerOffsetSourceStatus(referenceTickServer));
      AddCSVField(fields,n,levelsCompact);
      if(n != ArraySize(fields)) return false;



      string snapshotPayload = "";
      for(int j=0; j<ArraySize(fields); j++)
      {
         if(j > 0) snapshotPayload += ",";
         snapshotPayload += EscapeCSVField(fields[j]);
      }
      snapshotPayload += "\r\n";



      // One compact row stores all levels. If the write fails, do not update the
      // signature; the same state can be retried on a later book event.
      ResetLastError();
      uint written = FileWriteString(m_domLogHandle, snapshotPayload);
      if(written != (uint)StringLen(snapshotPayload))
      {
         m_domSnapshotWriteFailureCount++;
         m_domSnapshotCounter = nextSnapshotId; // Reserve the ID; a partial write must not reuse it.
         m_lastDOMObservedMonotonicMs = monotonicMs;
         Print("AI DOM logger ERROR: snapshot write was incomplete. snapshot_id=",nextSnapshotId,
               " expected_chars=",StringLen(snapshotPayload)," written_chars=",written,
               " error=",GetLastError(),". Check for an incomplete snapshot_id in the CSV.");
         FileFlush(m_domLogHandle);
         return false;
      }



      FileFlush(m_domLogHandle);
      m_domSnapshotCounter = nextSnapshotId;
      m_lastDOMObservedMonotonicMs = monotonicMs;
      m_lastDOMBookSignature = bookSignature;
      m_domSnapshotWriteCount++;
      return true;
   }



   string UtcString(datetime serverTime, int offsetSeconds)
   {
      if(serverTime <= 0) return "";
      // Do not manufacture UTC for tester data, old timestamps, or failed auto-detection.
      // A configured manual offset is permitted but is explicitly marked in utcConversionStatus.
      string status = ServerOffsetSourceStatus(serverTime);
      if(status == "TESTER_SERVER_TIME_UTC_UNVERIFIED" ||
         status == "SERVER_TIME_UNAVAILABLE" ||
         status == "HISTORICAL_OFFSET_NOT_VERIFIED" ||
         status == "AUTO_DETECT_FAILED_FALLBACK_USED") return "";
      return TimeToString(serverTime - offsetSeconds, TIME_DATE|TIME_SECONDS);
   }



   string ServerTimeString(datetime serverTime)
   {
      if(serverTime <= 0) return "";
      return TimeToString(serverTime, TIME_DATE|TIME_SECONDS);
   }



   bool LogSetupEvent(string eventType, SSetup &setup, ENUM_SIGNAL requestedSignal,
                      datetime barTime, long positionId, double netPnl, string outcome,
                      string exitReason="", double exitPrice=0.0, datetime exitTimeServer=0,
                      datetime positionOpenTimeServer=0, ulong dealTicket=0, ulong orderTicket=0,
                      string entryLinkStatus="", bool recoveredNoFeatureSnapshot=false)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION)) return false;
      int h = INVALID_HANDLE;
      if(!OpenAILogFile(h)) return false;



      const bool eventHasFeatures = (eventType == "MARKET" || eventType == "CANDIDATE" || eventType == "ENTRY");
      const int shift = 1; // Prediction features always use the last fully closed entry-timeframe candle.
      MqlRates bar;
      ZeroMemory(bar);
      MqlRates oneBar[];
      ArraySetAsSeries(oneBar, true);
      bool haveBar = eventHasFeatures && (CopyRates(m_symbol, SMC_ENTRY_TF, shift, 1, oneBar) == 1);
      if(haveBar) bar = oneBar[0];



      double atr = eventHasFeatures ? m_analyzerEntry.GetATR(shift) : EMPTY_VALUE;
      // Capture bid/ask from the same tick so spread and prices are internally consistent.
      MqlTick quote;
      ZeroMemory(quote);
      bool quoteOK = eventHasFeatures && SymbolInfoTick(m_symbol, quote) &&
                     quote.time_msc > 0 && quote.bid > 0.0 && quote.ask > 0.0 &&
                     quote.ask >= quote.bid;
      double bid = quoteOK ? quote.bid : EMPTY_VALUE;
      double ask = quoteOK ? quote.ask : EMPTY_VALUE;
      double pointSize = SymbolInfoDouble(m_symbol, SYMBOL_POINT);
      double spread = (quoteOK && pointSize > 0.0) ? (ask - bid) / pointSize : EMPTY_VALUE;
      bool htfDataValid = eventHasFeatures && m_analyzerHTF.HasHTFTrendData();
      int htfTrend = htfDataValid ? m_analyzerHTF.GetHTFTrend() : 0;
      double bookBidVolume = 0.0, bookAskVolume = 0.0;
      bool bookVolumesValid = eventHasFeatures && ReadMarketBookVolumes(bookBidVolume, bookAskVolume);



      double sma20 = eventHasFeatures ? GetMAValue(m_logSMA20Handle, shift) : EMPTY_VALUE;
      double sma50 = eventHasFeatures ? GetMAValue(m_logSMA50Handle, shift) : EMPTY_VALUE;
      double ema20 = eventHasFeatures ? GetMAValue(m_logEMA20Handle, shift) : EMPTY_VALUE;
      double ema50 = eventHasFeatures ? GetMAValue(m_logEMA50Handle, shift) : EMPTY_VALUE;
      double rsi14 = eventHasFeatures ? GetRSIValue(shift) : EMPTY_VALUE;
      double macdMain = eventHasFeatures ? GetMACDValue(0, shift) : EMPTY_VALUE;
      double macdSignal = eventHasFeatures ? GetMACDValue(1, shift) : EMPTY_VALUE;
      double vwap20 = eventHasFeatures ? GetVWAPValue(shift, 20) : EMPTY_VALUE;



      bool ohlcValid = haveBar && bar.open > 0.0 && bar.high >= MathMax(bar.open, bar.close) &&
                       bar.low > 0.0 && bar.low <= MathMin(bar.open, bar.close) && bar.high >= bar.low;
      bool featuresValid = eventHasFeatures && !recoveredNoFeatureSnapshot && ohlcValid && atr > 0.0 &&
                           IsUsableNumber(sma20) && IsUsableNumber(sma50) &&
                           IsUsableNumber(ema20) && IsUsableNumber(ema50) &&
                           IsUsableNumber(rsi14) && IsUsableNumber(macdMain) &&
                           IsUsableNumber(macdSignal) && IsUsableNumber(vwap20) && htfDataValid &&
                           quoteOK && pointSize > 0.0 && IsUsableNumber(spread) && spread >= 0.0;



      double entryForLog = eventHasFeatures ? setup.entryPrice : 0.0;
      double slForLog = eventHasFeatures ? setup.stopLoss : 0.0;
      double tpForLog = eventHasFeatures ? setup.takeProfit : 0.0;
      if(eventHasFeatures && entryForLog <= 0.0 && requestedSignal == SIGNAL_BUY) entryForLog = ask;
      else if(eventHasFeatures && entryForLog <= 0.0 && requestedSignal == SIGNAL_SELL) entryForLog = bid;



      double slDistanceForLog = 0.0;
      if(eventHasFeatures && !InpUseStructureOnlyExit && entryForLog > 0.0 &&
         (requestedSignal == SIGNAL_BUY || requestedSignal == SIGNAL_SELL))
      {
         // Legacy mode only. Structure-only collection must keep broker SL/TP blank,
         // not manufacture hypothetical levels in the entry dataset.
         slDistanceForLog = (slForLog > 0.0) ? MathAbs(entryForLog - slForLog) : CalculateStopDistance(atr);
         if(slForLog <= 0.0 && slDistanceForLog > 0.0)
            slForLog = NormalizeDouble((requestedSignal == SIGNAL_BUY) ? entryForLog - slDistanceForLog
                                                                        : entryForLog + slDistanceForLog, m_digits);
         if(tpForLog <= 0.0 && slDistanceForLog > 0.0)
            tpForLog = CalculateTakeProfitPrice(requestedSignal, entryForLog, slDistanceForLog);
      }



      datetime decisionServer = TimeCurrent();
      if(eventType == "ENTRY" && positionOpenTimeServer > 0) decisionServer = positionOpenTimeServer;
      if(eventType == "RESULT" && exitTimeServer > 0) decisionServer = exitTimeServer;
      datetime decisionBarServer = eventHasFeatures ? (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE) : 0;
      datetime featureBarServer = haveBar ? bar.time : 0;
      datetime htfBarServer = eventHasFeatures ? iTime(m_symbol, SMC_BIAS_TF, 1) : 0;
      int serverOffsetSeconds = EffectiveServerGMTOffsetSeconds();
      double decisionPrice = 0.0;
      if(eventHasFeatures)
      {
         // Market-direction labels must not differ just because the row is BUY or SELL.
         // Anchor MARKET/CANDIDATE rows to midpoint; ENTRY uses the actual fill price.
         if(bid > 0.0 && ask >= bid) decisionPrice = (bid + ask) * 0.5;
         if(eventType == "ENTRY" && entryForLog > 0.0) decisionPrice = entryForLog;
      }



      // Use the same server-offset conversion for the legacy timestamp and explicit decision timestamp.
      string decisionTimeUTC = UtcString(decisionServer, serverOffsetSeconds);
      string tsUtc = decisionTimeUTC;
      string decisionTimeServer = ServerTimeString(decisionServer);
      string decisionBarUTC = UtcString(decisionBarServer, serverOffsetSeconds);
      string decisionBarText = ServerTimeString(decisionBarServer);
      string featureBarUTC = UtcString(featureBarServer, serverOffsetSeconds);
      string featureBarText = ServerTimeString(featureBarServer);
      string htfBarUTC = UtcString(htfBarServer, serverOffsetSeconds);
      string htfBarText = ServerTimeString(htfBarServer);
      string exitTimeUTC = UtcString(exitTimeServer, serverOffsetSeconds);
      string exitTimeText = ServerTimeString(exitTimeServer);
      string positionOpenUTC = UtcString(positionOpenTimeServer, serverOffsetSeconds);
      string positionOpenText = ServerTimeString(positionOpenTimeServer);



      string confText = eventHasFeatures ? IntegerToString(setup.confidence) : "";
      string bosText = eventHasFeatures ? (setup.bos ? "1" : "0") : "";
      string chochText = eventHasFeatures ? (setup.choch ? "1" : "0") : "";
      string sweepText = eventHasFeatures ? (setup.liqSweep ? "1" : "0") : "";
      string obText = eventHasFeatures ? (setup.orderBlock ? "1" : "0") : "";
      string fvgText = eventHasFeatures ? (setup.fvg ? "1" : "0") : "";
      string pdText = eventHasFeatures ? (setup.premDisc ? "1" : "0") : "";
      string htfAlignText = eventHasFeatures ? (setup.htfAlign ? "1" : "0") : "";
      string htfTrendText = eventHasFeatures ? IntegerToString(htfTrend) : "";
      string filtersPassText = eventHasFeatures ? (setup.filtersPass ? "1" : "0") : "";
      string confPassText = eventHasFeatures ? (setup.confidencePass ? "1" : "0") : "";
      string setupEligibleText = eventHasFeatures ? (setup.setupEligible ? "1" : "0") : "";
      string htfEnabledText = eventHasFeatures ? (EffectiveUseHTFTrendFilter() ? "1" : "0") : "";
      string htfPassText = eventHasFeatures ? (setup.filterHTFPass ? "1" : "0") : "";
      string spreadEnabledText = eventHasFeatures ? (InpUseSpreadFilter ? "1" : "0") : "";
      string spreadPassText = eventHasFeatures ? (setup.filterSpreadPass ? "1" : "0") : "";
      string atrEnabledText = eventHasFeatures ? (InpUseATRFilter ? "1" : "0") : "";
      string atrPassText = eventHasFeatures ? (setup.filterATRPass ? "1" : "0") : "";
      string sessionEnabledText = eventHasFeatures ? (InpUseSessions ? "1" : "0") : "";
      string sessionPassText = eventHasFeatures ? (setup.filterSessionPass ? "1" : "0") : "";
      string volumeEnabledText = eventHasFeatures ? (EffectiveUseVolumeFilter() ? "1" : "0") : "";
      string volumePassText = eventHasFeatures ? (setup.filterVolumePass ? "1" : "0") : "";
      string labelStatus = eventHasFeatures ? "PENDING_OFFLINE_LABELING" : "NOT_APPLICABLE_DIRECTION";
      if(recoveredNoFeatureSnapshot) labelStatus=entryLinkStatus;
      string pnlText = (eventType == "RESULT") ? NumCSV(netPnl, 2) : "";
      string outcomeText = (eventType == "RESULT") ? outcome : "";
      string entryText = (eventHasFeatures && entryForLog > 0.0) ? NumCSV(entryForLog, m_digits) : "";
      string slText = (eventHasFeatures && slForLog > 0.0) ? NumCSV(slForLog, m_digits) : "";
      string tpText = (eventHasFeatures && tpForLog > 0.0) ? NumCSV(tpForLog, m_digits) : "";
      string openText = (eventHasFeatures && haveBar) ? NumCSV(bar.open, m_digits) : "";
      string highText = (eventHasFeatures && haveBar) ? NumCSV(bar.high, m_digits) : "";
      string lowText = (eventHasFeatures && haveBar) ? NumCSV(bar.low, m_digits) : "";
      string closeText = (eventHasFeatures && haveBar) ? NumCSV(bar.close, m_digits) : "";
      string tickVolText = (eventHasFeatures && haveBar) ? (string)bar.tick_volume : "";
      string realVolText = (eventHasFeatures && haveBar) ? (string)bar.real_volume : "";
      string featureShiftText = eventHasFeatures ? IntegerToString(shift) : "";
      string featuresValidText = eventHasFeatures ? (featuresValid ? "1" : "0") : "0";
      string rawConfidenceText = eventHasFeatures ? IntegerToString(setup.confidence) : "";
      string spreadText = (eventHasFeatures && quoteOK) ? NumCSV(spread, 1) : "";
      string bookBidText = (eventHasFeatures && bookVolumesValid) ? NumCSV(bookBidVolume, 8) : "";
      string bookAskText = (eventHasFeatures && bookVolumesValid) ? NumCSV(bookAskVolume, 8) : "";
      string bidText = (eventHasFeatures && quoteOK) ? NumCSV(bid, m_digits) : "";
      string askText = (eventHasFeatures && quoteOK) ? NumCSV(ask, m_digits) : "";
      string sma20Text = eventHasFeatures ? NumCSV(sma20, m_digits) : "";
      string sma50Text = eventHasFeatures ? NumCSV(sma50, m_digits) : "";
      string ema20Text = eventHasFeatures ? NumCSV(ema20, m_digits) : "";
      string ema50Text = eventHasFeatures ? NumCSV(ema50, m_digits) : "";
      string rsiText = eventHasFeatures ? NumCSV(rsi14, 5) : "";
      string macdMainText = eventHasFeatures ? NumCSV(macdMain, m_digits+2) : "";
      string macdSignalText = eventHasFeatures ? NumCSV(macdSignal, m_digits+2) : "";
      string atrText = (eventHasFeatures && atr > 0.0) ? NumCSV(atr, m_digits) : "";
      string vwapText = eventHasFeatures ? NumCSV(vwap20, m_digits) : "";
      string decisionPriceText = (eventHasFeatures && decisionPrice > 0.0) ? NumCSV(decisionPrice, m_digits) : "";
      string exitPriceText = (eventType == "RESULT" && exitPrice > 0.0) ? NumCSV(exitPrice, m_digits) : "";
      string setupReasonText = eventHasFeatures ? setup.reason : "";
      string regimeText = eventHasFeatures ? m_marketRegime : "";
      string decisionOffsetStatus = ServerOffsetSourceStatus(decisionServer);
      bool utcCanBeConverted = (decisionOffsetStatus == "CURRENT_OFFSET_ESTIMATE" ||
                                decisionOffsetStatus == "MANUAL_OFFSET_CONFIGURED");
      string offsetText = utcCanBeConverted ? IntegerToString(serverOffsetSeconds) : "";
      string dealTicketText = (dealTicket > 0) ? (string)dealTicket : "";
      string orderTicketText = (orderTicket > 0) ? (string)orderTicket : "";
      string entryLinkStatusText = entryLinkStatus;
      if(entryLinkStatusText=="")
      {
         if(eventType=="ENTRY") entryLinkStatusText="CONFIRMED";
         else if(eventType=="RESULT") entryLinkStatusText="CHECK_POSITION_ID_JOIN";
         else entryLinkStatusText="NOT_APPLICABLE";
      }
      string utcConversionStatus = decisionOffsetStatus;



      if(recoveredNoFeatureSnapshot)
      {
         // Preserve trade identity/prices/times, but do not pretend current indicators are entry-time features.
         confText=""; bosText=""; chochText=""; sweepText=""; obText=""; fvgText=""; pdText=""; htfAlignText=""; htfTrendText="";
         filtersPassText=""; confPassText=""; setupEligibleText=""; htfEnabledText=""; htfPassText="";
         spreadEnabledText=""; spreadPassText=""; atrEnabledText=""; atrPassText="";
         sessionEnabledText=""; sessionPassText=""; volumeEnabledText=""; volumePassText="";
         rawConfidenceText=""; setupReasonText=(setup.reason!="" ? setup.reason : "ENTRY_FEATURE_SNAPSHOT_UNAVAILABLE"); regimeText="";
         openText=""; highText=""; lowText=""; closeText=""; tickVolText=""; realVolText="";
         spreadText=""; bookBidText=""; bookAskText=""; bidText=""; askText="";
         sma20Text=""; sma50Text=""; ema20Text=""; ema50Text=""; rsiText=""; macdMainText=""; macdSignalText=""; atrText=""; vwapText="";
         featureShiftText=""; featuresValidText="0"; decisionPriceText="";
         decisionBarUTC=""; decisionBarText=""; featureBarUTC=""; featureBarText=""; htfBarUTC=""; htfBarText="";
      }



      string fields[87];
      int n = 0;
      // Original schema columns 1-47 (kept in the same order).
      AddCSVField(fields,n,eventType);
      AddCSVField(fields,n,tsUtc);
      AddCSVField(fields,n,featureBarUTC);
      AddCSVField(fields,n,m_symbol);
      AddCSVField(fields,n,EnumToString(SMC_ENTRY_TF));
      AddCSVField(fields,n,SignalText(requestedSignal));
      AddCSVField(fields,n,confText);
      AddCSVField(fields,n,bosText);
      AddCSVField(fields,n,chochText);
      AddCSVField(fields,n,sweepText);
      AddCSVField(fields,n,obText);
      AddCSVField(fields,n,fvgText);
      AddCSVField(fields,n,pdText);
      AddCSVField(fields,n,htfAlignText);
      AddCSVField(fields,n,htfTrendText);
      AddCSVField(fields,n,openText);
      AddCSVField(fields,n,highText);
      AddCSVField(fields,n,lowText);
      AddCSVField(fields,n,closeText);
      AddCSVField(fields,n,tickVolText);
      AddCSVField(fields,n,realVolText);
      AddCSVField(fields,n,spreadText);
      AddCSVField(fields,n,bidText);
      AddCSVField(fields,n,askText);
      AddCSVField(fields,n,sma20Text);
      AddCSVField(fields,n,sma50Text);
      AddCSVField(fields,n,ema20Text);
      AddCSVField(fields,n,ema50Text);
      AddCSVField(fields,n,rsiText);
      AddCSVField(fields,n,macdMainText);
      AddCSVField(fields,n,macdSignalText);
      AddCSVField(fields,n,atrText);
      AddCSVField(fields,n,vwapText);
      AddCSVField(fields,n,entryText);
      AddCSVField(fields,n,slText);
      AddCSVField(fields,n,tpText);
      AddCSVField(fields,n,(string)positionId);
      AddCSVField(fields,n,pnlText);
      AddCSVField(fields,n,outcomeText);
      AddCSVField(fields,n,"");
      AddCSVField(fields,n,"");
      AddCSVField(fields,n,"");
      AddCSVField(fields,n,"");
      AddCSVField(fields,n,labelStatus);
      AddCSVField(fields,n,bookBidText);
      AddCSVField(fields,n,bookAskText);
      AddCSVField(fields,n,""); // trade_count is unavailable on a generic MT5 feed; do not invent it.
      // Schema extension columns 48-85 (retained in v8).
      AddCSVField(fields,n,decisionTimeUTC);
      AddCSVField(fields,n,decisionTimeServer);
      AddCSVField(fields,n,decisionBarUTC);
      AddCSVField(fields,n,decisionBarText);
      AddCSVField(fields,n,featureBarUTC);
      AddCSVField(fields,n,featureBarText);
      AddCSVField(fields,n,featureShiftText);
      AddCSVField(fields,n,featuresValidText);
      AddCSVField(fields,n,rawConfidenceText);
      AddCSVField(fields,n,filtersPassText);
      AddCSVField(fields,n,confPassText);
      AddCSVField(fields,n,setupEligibleText);
      AddCSVField(fields,n,htfEnabledText);
      AddCSVField(fields,n,htfPassText);
      AddCSVField(fields,n,spreadEnabledText);
      AddCSVField(fields,n,spreadPassText);
      AddCSVField(fields,n,atrEnabledText);
      AddCSVField(fields,n,atrPassText);
      AddCSVField(fields,n,sessionEnabledText);
      AddCSVField(fields,n,sessionPassText);
      AddCSVField(fields,n,volumeEnabledText);
      AddCSVField(fields,n,volumePassText);
      AddCSVField(fields,n,setupReasonText);
      AddCSVField(fields,n,regimeText);
      AddCSVField(fields,n,exitReason);
      AddCSVField(fields,n,exitPriceText);
      AddCSVField(fields,n,exitTimeUTC);
      AddCSVField(fields,n,exitTimeText);
      AddCSVField(fields,n,positionOpenUTC);
      AddCSVField(fields,n,positionOpenText);
      AddCSVField(fields,n,decisionPriceText);
      AddCSVField(fields,n,offsetText);
      AddCSVField(fields,n,dealTicketText);
      AddCSVField(fields,n,htfBarUTC);
      AddCSVField(fields,n,htfBarText);
      AddCSVField(fields,n,orderTicketText);
      AddCSVField(fields,n,entryLinkStatusText);
      AddCSVField(fields,n,utcConversionStatus);
      AddCSVField(fields,n,(eventHasFeatures ? EnumToString(SMC_CONFIRM_TF) : ""));
      AddCSVField(fields,n,(eventHasFeatures ? IntegerToString(m_analyzerConfirmTF.GetHTFTrend()) : ""));



      ulong fileSizeBefore = FileSize(h);
      bool rowBuilt = (n == ArraySize(fields));
      bool rowWritten = rowBuilt && WriteCSVRow(h, fields);
      FileFlush(h);
      bool writeOK = rowWritten && (FileSize(h) > fileSizeBefore);
      FileClose(h);
      if(!writeOK) Print("AI logger ERROR: row write failed for event_type=", eventType,
                         " position_id=", positionId, ". Error=", GetLastError());
      return writeOK;
   }



   void LogMarketSnapshotOncePerBar(datetime barTime, SSetup &buySetup, SSetup &sellSetup)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION) || barTime<=0) return;
      // Keep BUY and SELL market contexts separate; do not OR opposite-side features together.
      if(barTime!=m_lastLoggedMarketBuyBar)
      {
         if(LogSetupEvent("MARKET",buySetup,SIGNAL_BUY,barTime,0,0.0,""))
            m_lastLoggedMarketBuyBar=barTime;
      }
      if(barTime!=m_lastLoggedMarketSellBar)
      {
         if(LogSetupEvent("MARKET",sellSetup,SIGNAL_SELL,barTime,0,0.0,""))
            m_lastLoggedMarketSellBar=barTime;
      }
   }



   void LogCandidateOncePerBar(SSetup &setup, ENUM_SIGNAL requestedSignal, datetime barTime)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION) || barTime <= 0) return;
      // Log one directional assessment per side and bar, including low-score setups.
      // Filtering low-confidence rows here would create selection bias in the training data.
      datetime lastLogged = (requestedSignal == SIGNAL_BUY ? m_lastLoggedBuyBar : m_lastLoggedSellBar);
      if(barTime == lastLogged) return;
      if(LogSetupEvent("CANDIDATE", setup, requestedSignal, barTime, 0, 0.0, ""))
      {
         if(requestedSignal == SIGNAL_BUY) m_lastLoggedBuyBar = barTime;
         else m_lastLoggedSellBar = barTime;
      }
   }



   bool LogOpenedPositionForId(SSetup &setup,long positionId,ulong dealTicket,ulong orderTicket,
                               datetime positionOpenServer,double actualEntryPrice,bool recoveredNoSnapshot)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION) || positionId<=0) return false;
      if(IdInArray(positionId,m_loggedEntryIds)) return true;
      setup.entryPrice=(actualEntryPrice>0.0 ? actualEntryPrice : setup.entryPrice);
      // Prefer the currently open position's actual SL/TP if available.
      for(int i=PositionsTotal()-1;i>=0;i--)
      {
         if(!SelectMine(i)) continue;
         if((long)PositionGetInteger(POSITION_IDENTIFIER)!=positionId) continue;
         setup.entryPrice=PositionGetDouble(POSITION_PRICE_OPEN);
         setup.stopLoss=PositionGetDouble(POSITION_SL);
         setup.takeProfit=PositionGetDouble(POSITION_TP);
         positionOpenServer=(datetime)PositionGetInteger(POSITION_TIME);
         break;
      }
      if(setup.entryPrice<=0.0)
      {
         Print("AI logger WARNING: cannot resolve entry price for position_id=",positionId,"; entry remains pending.");
         return false;
      }
      bool featureSnapshotUnavailable=recoveredNoSnapshot;
      if(!featureSnapshotUnavailable && positionOpenServer>0)
      {
         int entryBarShift=iBarShift(m_symbol,SMC_ENTRY_TF,positionOpenServer,false);
         if(entryBarShift!=0) featureSnapshotUnavailable=true;
      }
      string linkStatus="CONFIRMED";
      if(featureSnapshotUnavailable)
         linkStatus=(recoveredNoSnapshot ? "RECOVERED_FEATURES_UNAVAILABLE" : "STALE_ENTRY_FEATURE_SNAPSHOT");
      bool ok=LogSetupEvent("ENTRY",setup,setup.signal,positionOpenServer,positionId,0.0,"",
                            "", 0.0,0,positionOpenServer,dealTicket,orderTicket,linkStatus,featureSnapshotUnavailable);
      if(ok) RememberId(positionId,m_loggedEntryIds);
      return ok;
   }



   void LogOpenedPosition(SSetup &setup)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION)) return;
      long positionId=m_trader.GetLastPositionId();
      ulong dealTicket=m_trader.GetLastDealTicket();
      ulong orderTicket=m_trader.GetLastOrderTicket();
      datetime openTime=m_trader.GetLastDealTime();
      double actualPrice=m_trader.GetLastDealPrice();
      if(positionId>0 && LogOpenedPositionForId(setup,positionId,dealTicket,orderTicket,openTime,actualPrice,false))
      {
         m_hasPendingEntrySetup=false;
         m_pendingEntryOrderTicket=0;
         m_deferredOpeningPositionId=0; m_deferredOpeningDealTicket=0; m_deferredOpeningOrderTicket=0;
         return;
      }
      // Store the original setup in memory until the trade transaction/history exposes its position ID.
      m_pendingEntrySetup=setup;
      m_hasPendingEntrySetup=true;
      m_pendingEntryOrderTicket=orderTicket;
      if(m_deferredOpeningPositionId>0)
      {
         if(LogOpenedPositionForId(m_pendingEntrySetup,m_deferredOpeningPositionId,
                                   m_deferredOpeningDealTicket,m_deferredOpeningOrderTicket,
                                   m_deferredOpeningDealTime,m_deferredOpeningDealPrice,false))
         {
            m_hasPendingEntrySetup=false; m_pendingEntryOrderTicket=0;
            m_deferredOpeningPositionId=0; m_deferredOpeningDealTicket=0; m_deferredOpeningOrderTicket=0;
            return;
         }
      }
      Print("AI logger NOTICE: ENTRY not yet linked; retaining setup to retry when the deal/position ID becomes available. order_ticket=",orderTicket);
   }



   string DealReasonText(ENUM_DEAL_REASON reason,long positionId=0)
   {
      if(reason==DEAL_REASON_SL && positionId>0 && GlobalVariableCheck(SMCTrailingActiveKey(positionId)))
         return "MODIFIED_STOP_LOSS";
      if(reason==DEAL_REASON_EXPERT && positionId>0 && GlobalVariableCheck(SMCExitReasonKey(positionId)))
         return SMCExitReasonFromCode(GlobalVariableGet(SMCExitReasonKey(positionId)));
      switch(reason)
      {
         case DEAL_REASON_TP:       return "TAKE_PROFIT";
         case DEAL_REASON_SL:       return "STOP_LOSS";
         case DEAL_REASON_SO:       return "STOP_OUT";
         case DEAL_REASON_EXPERT:   return "EA_MANAGED_EXIT_UNKNOWN";
         case DEAL_REASON_CLIENT:   return "CLIENT_TERMINAL";
         case DEAL_REASON_MOBILE:   return "MOBILE";
         case DEAL_REASON_WEB:      return "WEB";
         case DEAL_REASON_ROLLOVER: return "ROLLOVER";
         default:                  return "OTHER_" + IntegerToString((int)reason);
      }
   }



   bool LogClosedDeal(long positionId, double netPnl, string exitReason,
                      double exitPrice, datetime exitTimeServer, datetime positionOpenTimeServer,
                      ulong exitDealTicket)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION)) return false;
      SSetup blank;
      blank.signal = SIGNAL_NONE; blank.confidence = 0;
      blank.bos = false; blank.choch = false; blank.liqSweep = false;
      blank.orderBlock = false; blank.fvg = false; blank.premDisc = false; blank.htfAlign = false;
      blank.entryPrice = 0; blank.stopLoss = 0; blank.takeProfit = 0; blank.reason = "";
      blank.filterHTFPass = false; blank.filterSpreadPass = false; blank.filterATRPass = false;
      blank.filterSessionPass = false; blank.filterVolumePass = false; blank.filtersPass = false;
      blank.confidencePass = false; blank.setupEligible = false;
      string outcome = netPnl > 0.000001 ? "WIN" : (netPnl < -0.000001 ? "LOSS" : "FLAT");
      ulong exitOrderTicket=0;
      if(exitDealTicket>0 && HistoryDealSelect(exitDealTicket))
         exitOrderTicket=(ulong)HistoryDealGetInteger(exitDealTicket,DEAL_ORDER);
      return LogSetupEvent("RESULT", blank, SIGNAL_NONE, exitTimeServer, positionId, netPnl, outcome,
                           exitReason, exitPrice, exitTimeServer, positionOpenTimeServer, exitDealTicket,
                           exitOrderTicket,"CHECK_POSITION_ID_JOIN",false);
   }



   bool LoadLoggedPositionIds()
   {
      int locationFlag=AILogLocationFlag();
      string logFileName=AILogFileName();
      int h=FileOpen(logFileName,FILE_READ|FILE_CSV|FILE_ANSI|FILE_SHARE_READ|FILE_SHARE_WRITE|locationFlag,',');
      if(h==INVALID_HANDLE) { Print("AI logger: cannot read existing log to restore IDs. Error=",GetLastError()); return false; }
      // Consume the schema header (87 CSV fields).
      for(int c=0;c<87 && !FileIsEnding(h);c++) FileReadString(h);
      while(!FileIsEnding(h))
      {
         string eventType=FileReadString(h);
         if(eventType=="" && FileIsEnding(h)) break;
         string positionText="", directionText="", barServerText="";
         for(int c=1;c<87;c++)
         {
            string cell=FileReadString(h);
            if(c==5) directionText=cell;
            if(c==36) positionText=cell; // position_id, zero-based CSV column 36
            if(c==50) barServerText=cell; // decision_bar_time_server (zero-based CSV column 50)
         }
         long pid=(long)StringToInteger(positionText);
         if(pid>0)
         {
            if(eventType=="ENTRY") RememberId(pid,m_loggedEntryIds);
            else if(eventType=="RESULT") RememberId(pid,m_loggedResultIds);
         }
         datetime loggedBar=(barServerText!="" ? StringToTime(barServerText) : 0);
         if(loggedBar>0 && directionText=="BUY")
         {
            if(eventType=="MARKET" && loggedBar>m_lastLoggedMarketBuyBar) m_lastLoggedMarketBuyBar=loggedBar;
            if(eventType=="CANDIDATE" && loggedBar>m_lastLoggedBuyBar) m_lastLoggedBuyBar=loggedBar;
         }
         else if(loggedBar>0 && directionText=="SELL")
         {
            if(eventType=="MARKET" && loggedBar>m_lastLoggedMarketSellBar) m_lastLoggedMarketSellBar=loggedBar;
            if(eventType=="CANDIDATE" && loggedBar>m_lastLoggedSellBar) m_lastLoggedSellBar=loggedBar;
         }
      }
      FileClose(h);
      Print("AI logger: restored ",ArraySize(m_loggedEntryIds)," ENTRY IDs and ",ArraySize(m_loggedResultIds)," RESULT IDs from the existing CSV.");
      return true;
   }



   void LogRecoveredEntry(long positionId,ENUM_SIGNAL signal,double entryPrice,double sl,double tp,
                          datetime openTime,ulong openingDeal,ulong openingOrder)
   {
      if(positionId<=0 || IdInArray(positionId,m_loggedEntryIds)) return;
      SSetup recovered;
      recovered.signal=signal; recovered.confidence=0;
      recovered.bos=false; recovered.choch=false; recovered.liqSweep=false;
      recovered.orderBlock=false; recovered.fvg=false; recovered.premDisc=false; recovered.htfAlign=false;
      recovered.entryPrice=entryPrice; recovered.stopLoss=sl; recovered.takeProfit=tp;
      recovered.reason="RECOVERED_AFTER_RESTART_FEATURE_SNAPSHOT_UNAVAILABLE";
      recovered.filterHTFPass=false; recovered.filterSpreadPass=false; recovered.filterATRPass=false;
      recovered.filterSessionPass=false; recovered.filterVolumePass=false; recovered.filtersPass=false;
      recovered.confidencePass=false; recovered.setupEligible=false;
      LogOpenedPositionForId(recovered,positionId,openingDeal,openingOrder,openTime,entryPrice,true);
   }



   void RecoverHistoricalEntriesAndResults(bool fullHistoryScan=true)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION)) return;
      datetime historyFrom = fullHistoryScan ? 0 : TimeCurrent()-86400*30;
      if(!HistorySelect(historyFrom,TimeCurrent()))
      {
         Print("AI logger WARNING: could not select account history for restart recovery. Error=",GetLastError());
         return;
      }
      long positionIds[];
      int total=HistoryDealsTotal();
      for(int i=0;i<total;i++)
      {
         ulong deal=HistoryDealGetTicket(i);
         if(deal==0) continue;
         if(HistoryDealGetString(deal,DEAL_SYMBOL)!=m_symbol) continue;
         if(HistoryDealGetInteger(deal,DEAL_MAGIC)!=(long)InpMagic) continue;
         long entryType=HistoryDealGetInteger(deal,DEAL_ENTRY);
         if(entryType!=DEAL_ENTRY_IN && entryType!=DEAL_ENTRY_INOUT) continue;
         long pid=(long)HistoryDealGetInteger(deal,DEAL_POSITION_ID);
         if(pid<=0) continue;
         bool known=false;
         for(int j=0;j<ArraySize(positionIds);j++) if(positionIds[j]==pid) { known=true; break; }
         if(!known) { int n=ArraySize(positionIds); ArrayResize(positionIds,n+1); positionIds[n]=pid; }
      }



      for(int p=0;p<ArraySize(positionIds);p++)
      {
         long pid=positionIds[p];
         double openPrice=0.0, sl=0.0, tp=0.0, netPnl=0.0, exitPrice=0.0;
         datetime openTime=0, exitTime=0;
         ulong openDeal=0, openOrder=0, exitDeal=0;
         ENUM_SIGNAL direction=SIGNAL_NONE;
         string exitReason="";
         bool haveOpening=false,haveClosing=false;



         if(!HistorySelectByPosition((ulong)pid)) continue;
         int deals=HistoryDealsTotal();
         for(int d=0;d<deals;d++)
         {
            ulong deal=HistoryDealGetTicket(d);
            if(deal==0 || HistoryDealGetString(deal,DEAL_SYMBOL)!=m_symbol) continue;
            long entry=HistoryDealGetInteger(deal,DEAL_ENTRY);
            long magic=HistoryDealGetInteger(deal,DEAL_MAGIC);
            datetime t=(datetime)HistoryDealGetInteger(deal,DEAL_TIME);
            if(magic==(long)InpMagic && (entry==DEAL_ENTRY_IN || entry==DEAL_ENTRY_INOUT))
            {
               if(!haveOpening || t<openTime)
               {
                  haveOpening=true; openTime=t; openPrice=HistoryDealGetDouble(deal,DEAL_PRICE);
                  openDeal=deal; openOrder=(ulong)HistoryDealGetInteger(deal,DEAL_ORDER);
                  long dealType=HistoryDealGetInteger(deal,DEAL_TYPE);
                  direction=(dealType==DEAL_TYPE_BUY ? SIGNAL_BUY : (dealType==DEAL_TYPE_SELL ? SIGNAL_SELL : SIGNAL_NONE));
               }
            }
            netPnl += HistoryDealGetDouble(deal,DEAL_PROFIT)+HistoryDealGetDouble(deal,DEAL_SWAP)+
                      HistoryDealGetDouble(deal,DEAL_COMMISSION)+HistoryDealGetDouble(deal,DEAL_FEE);
            if(entry==DEAL_ENTRY_OUT || entry==DEAL_ENTRY_OUT_BY || entry==DEAL_ENTRY_INOUT)
            {
               haveClosing=true;
               if(t>=exitTime)
               {
                  exitTime=t; exitPrice=HistoryDealGetDouble(deal,DEAL_PRICE); exitDeal=deal;
                  exitReason=DealReasonText((ENUM_DEAL_REASON)HistoryDealGetInteger(deal,DEAL_REASON),pid);
               }
            }
         }
         if(!haveOpening || direction==SIGNAL_NONE) continue;



         bool currentlyOpen=IsManagedPositionOpenById(pid);
         if(currentlyOpen)
         {
            for(int i=PositionsTotal()-1;i>=0;i--)
            {
               if(!SelectMine(i) || (long)PositionGetInteger(POSITION_IDENTIFIER)!=pid) continue;
               openPrice=PositionGetDouble(POSITION_PRICE_OPEN);
               sl=PositionGetDouble(POSITION_SL); tp=PositionGetDouble(POSITION_TP);
               openTime=(datetime)PositionGetInteger(POSITION_TIME);
               direction=(PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? SIGNAL_BUY : SIGNAL_SELL);
               break;
            }
         }
         LogRecoveredEntry(pid,direction,openPrice,sl,tp,openTime,openDeal,openOrder);
         if(!IdInArray(pid,m_loggedEntryIds))
         {
            Print("AI logger ERROR: recovery could not persist ENTRY; refusing a possible orphan RESULT for position_id=",pid);
            continue;
         }
         if(!currentlyOpen && haveClosing && !IdInArray(pid,m_loggedResultIds))
         {
            if(LogClosedDeal(pid,netPnl,exitReason,exitPrice,exitTime,openTime,exitDeal))
            {
               RememberId(pid,m_loggedResultIds);
               if(GlobalVariableCheck(SMCExitReasonKey(pid))) GlobalVariableDel(SMCExitReasonKey(pid));
               if(GlobalVariableCheck(SMCTrailingActiveKey(pid))) GlobalVariableDel(SMCTrailingActiveKey(pid));
               if(GlobalVariableCheck(SMCStopModifyAttemptKey(pid))) GlobalVariableDel(SMCStopModifyAttemptKey(pid));
               if(GlobalVariableCheck(SMCStopModifyWarningKey(pid))) GlobalVariableDel(SMCStopModifyWarningKey(pid));
            }
         }
      }
   }



   int CountManagedPositions(int direction=0)
   {
      int count=0;
      for(int i=PositionsTotal()-1;i>=0;i--)
      {
         if(!SelectMine(i)) continue;
         long type=PositionGetInteger(POSITION_TYPE);
         if(direction==1 && type!=POSITION_TYPE_BUY) continue;
         if(direction==-1 && type!=POSITION_TYPE_SELL) continue;
         count++;
      }
      return count;
   }



   double ManagedBasketProfit()
   {
      double total=0.0;
      for(int i=PositionsTotal()-1;i>=0;i--)
      {
         if(!SelectMine(i)) continue;
         total+=PositionGetDouble(POSITION_PROFIT)+PositionGetDouble(POSITION_SWAP);
      }
      return total;
   }



   void ManageBasket()
   {
      if(!InpEnableBasketManager) return;
      int count=CountManagedPositions();
      if(count==0) { m_basketPeakProfit=0.0; return; }
      double pnl=ManagedBasketProfit();
      if(pnl>m_basketPeakProfit) m_basketPeakProfit=pnl;
      bool closeBasket=false;
      string why="";
      if(InpBasketTakeProfitMoney>0 && pnl>=InpBasketTakeProfitMoney)
      { closeBasket=true; why="basket take-profit"; }
      else if(InpBasketStopLossMoney>0 && pnl<=-InpBasketStopLossMoney)
      { closeBasket=true; why="basket emergency loss limit"; }
      else if(InpBasketProfitLockStart>0 && m_basketPeakProfit>=InpBasketProfitLockStart &&
              InpBasketProfitLockGiveback>0 && pnl<=m_basketPeakProfit-InpBasketProfitLockGiveback)
      { closeBasket=true; why="basket profit lock"; }
      if(closeBasket)
      {
         Print("SMC Scalper: closing basket: ",why," | floating P/L=",DoubleToString(pnl,2));
         int exitCode=(why=="basket take-profit" ? 3 : (why=="basket emergency loss limit" ? 4 : 5));
         m_trader.CloseAll(exitCode);
         m_basketPeakProfit=0.0;
      }
   }



   void ManageStructureExits()
   {
      if(!InpUseStructureOnlyExit) return;
      int buyCount=CountManagedPositions(1);
      int sellCount=CountManagedPositions(-1);
      if(buyCount==0 && sellCount==0) return;

      // All checks use confirmed/closed Entry-TF bars through CSMCAnalyzer.
      bool bearishCHoCH=(InpExitOnOppositeCHoCH && m_analyzerEntry.DetectCHoCH(false));
      bool bullishCHoCH=(InpExitOnOppositeCHoCH && m_analyzerEntry.DetectCHoCH(true));
      bool bearishBOS=(InpExitOnOppositeBOS && m_analyzerEntry.DetectBOS(false));
      bool bullishBOS=(InpExitOnOppositeBOS && m_analyzerEntry.DetectBOS(true));

      if(buyCount>0)
      {
         if(bearishCHoCH)
         {
            Print("SMC Scalper: STRUCTURE EXIT - bearish CHoCH confirmed; closing EA BUY positions.");
            m_trader.CloseByType(0,8);
         }
         else if(bearishBOS)
         {
            Print("SMC Scalper: STRUCTURE EXIT - bearish BOS confirmed; closing EA BUY positions.");
            m_trader.CloseByType(0,9);
         }
      }

      if(sellCount>0)
      {
         if(bullishCHoCH)
         {
            Print("SMC Scalper: STRUCTURE EXIT - bullish CHoCH confirmed; closing EA SELL positions.");
            m_trader.CloseByType(1,8);
         }
         else if(bullishBOS)
         {
            Print("SMC Scalper: STRUCTURE EXIT - bullish BOS confirmed; closing EA SELL positions.");
            m_trader.CloseByType(1,9);
         }
      }
   }



   string DetectMarketRegime()
   {
      double atr=m_analyzerEntry.GetATR(1);
      if(atr<=0) return "UNKNOWN";
      MqlRates rates[];
      ArraySetAsSeries(rates,true);
      int need=MathMax(10,InpRegimeATRLookback+2);
      int copied=CopyRates(m_symbol,SMC_ENTRY_TF,0,need,rates);
      if(copied<10) return "UNKNOWN";
      double sumTR=0.0; int n=0;
      for(int i=1;i<copied-1;i++)
      {
         double tr=MathMax(rates[i].high-rates[i].low,
                   MathMax(MathAbs(rates[i].high-rates[i+1].close),MathAbs(rates[i].low-rates[i+1].close)));
         sumTR+=tr; n++;
      }
      double avg=(n>0 ? sumTR/n : atr);
      double ratio=(avg>0 ? atr/avg : 1.0);
      int trend=m_analyzerHTF.GetHTFTrend();
      if(ratio>=InpHighVolATRRatio) return "HIGH_VOLATILITY";
      if(trend!=0 && ratio>=1.10) return "STRONG_TREND";
      if(trend!=0) return "TRANSITION_TREND";
      return "RANGE";
   }



   bool RegimeAllowsNewEntry()
   {
      if(!InpUseRegimeFilter) { m_marketRegime="FILTER_OFF"; return true; }
      m_marketRegime=DetectMarketRegime();
      if(m_marketRegime=="HIGH_VOLATILITY" && !InpAllowHighVolatility)
      { LogThrottled("regime_hv","SMC Scalper: entry blocked by regime filter: HIGH_VOLATILITY"); return false; }
      if(m_marketRegime=="RANGE" && !InpAllowRangeRegime)
      { LogThrottled("regime_range","SMC Scalper: entry blocked by regime filter: RANGE"); return false; }
      return true;
   }



   double NormalizeVolumeToStep(double volume)
   {
      double vmin=SymbolInfoDouble(m_symbol,SYMBOL_VOLUME_MIN);
      double vmax=MathMin(SymbolInfoDouble(m_symbol,SYMBOL_VOLUME_MAX),InpMaxLotSize); // Never exceed the global lot cap.
      double step=SymbolInfoDouble(m_symbol,SYMBOL_VOLUME_STEP);
      if(step<=0 || vmax<vmin) return 0.0;
      if(volume < vmin) return 0.0;
      volume=MathMin(vmax,volume);
      volume=MathFloor(volume/step)*step;
      int digits=2;
      if(step>=1.0) digits=0; else if(step>=0.1) digits=1; else if(step>=0.01) digits=2; else digits=3;
      return NormalizeDouble(volume,digits);
   }



   void ManageControlledGrid()
   {
      // Grid/recovery is intentionally disabled for no-SL/TP structure-exit collection.
      if(InpUseStructureOnlyExit) return;
      if(!InpEnableGrid || !m_running || m_paused) return;
      if(InpAIDataCollectionDemoMode && !m_tradeExecutionAllowedByMode) return;
      if(!m_risk.CanOpen()) return;
      if(InpGridMaxOrdersPerCycle<2 || InpGridStepATR<=0) return;
      if(TimeCurrent()-m_lastGridTime<MathMax(1,InpGridCooldownSeconds)) return;
      int buys=CountManagedPositions(1), sells=CountManagedPositions(-1);
      if(buys>0 && sells>0) return;
      int direction=(buys>0 ? 1 : (sells>0 ? -1 : 0));
      if(direction==0) return;
      int cycleCount=buys+sells;
      if(cycleCount>=MathMin(10,InpGridMaxOrdersPerCycle)) return;
      if(!RegimeAllowsNewEntry()) return;
      double atr=m_analyzerEntry.GetATR(1);
      if(atr<=0) return;
      double latestOpen=0.0;
      datetime latestTime=0;
      for(int i=PositionsTotal()-1;i>=0;i--)
      {
         if(!SelectMine(i)) continue;
         long type=PositionGetInteger(POSITION_TYPE);
         if((direction==1 && type!=POSITION_TYPE_BUY) ||
            (direction==-1 && type!=POSITION_TYPE_SELL)) continue;
         datetime pt=(datetime)PositionGetInteger(POSITION_TIME);
         if(pt>=latestTime) { latestTime=pt; latestOpen=PositionGetDouble(POSITION_PRICE_OPEN); }
      }
      double now=(direction==1 ? SymbolInfoDouble(m_symbol,SYMBOL_BID) : SymbolInfoDouble(m_symbol,SYMBOL_ASK));
      bool adverse=(direction==1 ? now<=latestOpen-atr*InpGridStepATR : now>=latestOpen+atr*InpGridStepATR);
      if(!adverse) return;
      double slDist=(InpStopLossPoints>0 ? InpStopLossPoints*m_point : atr*InpATRMultiplier);
      if(slDist<=0) return;
      ENUM_SIGNAL sig=(direction==1 ? SIGNAL_BUY : SIGNAL_SELL);
      double entry=(direction==1 ? SymbolInfoDouble(m_symbol,SYMBOL_ASK) : SymbolInfoDouble(m_symbol,SYMBOL_BID));
      double sl=(direction==1 ? entry-slDist : entry+slDist);
      double tp=CalculateTakeProfitPrice(sig,entry,slDist);
      if(!MakeStopsBrokerSafe(sig,sl,tp)) return;
      double volume=CalculateRiskVolume(sig,entry,sl);
      double fraction=MathMax(0.05,MathMin(InpGridRiskFraction,0.50));
      if(InpEnableRecovery) fraction=MathMin(fraction,MathMax(0.10,MathMin(InpRecoveryLotMultiplier,1.0)));
      volume=NormalizeVolumeToStep(volume*fraction/MathMax(1,InpGridMaxOrdersPerCycle-1));
      if(volume<=0) return;
      
      if(m_trader.OpenTrade(sig,volume,sl,tp,StringFormat("SMC GRID %d/%d",cycleCount+1,InpGridMaxOrdersPerCycle)))
      {
         // [v3.17] FIX: Register grid trade in risk manager and rate limit
         m_risk.RegisterTrade();
         m_tradesThisMinute++;
         
         SSetup gridSetup=EvaluateSetup(sig);
         gridSetup.signal=sig;
         gridSetup.entryPrice=(m_trader.GetLastDealPrice()>0.0 ? m_trader.GetLastDealPrice() : entry);
         gridSetup.stopLoss=sl;
         gridSetup.takeProfit=tp;
         gridSetup.reason += "GRID_ENTRY ";
         LogOpenedPosition(gridSetup);
         m_lastGridTime=TimeCurrent();
         Print("SMC Scalper: controlled grid addition ",cycleCount+1,"/",InpGridMaxOrdersPerCycle,
               " volume=",DoubleToString(volume,2)," regime=",m_marketRegime);
      }
   }



   void CloseOppositePositions(ENUM_SIGNAL newSignal)
   {
      if(InpUseStructureOnlyExit) return;
      if(!InpCloseOppositeBeforeEntry) return;
      if(newSignal==SIGNAL_BUY && CountManagedPositions(-1)>0) m_trader.CloseByType(1,6);
      if(newSignal==SIGNAL_SELL && CountManagedPositions(1)>0) m_trader.CloseByType(0,6);
   }



   string BoolStr(bool b) { return b ? "YES" : "NO"; }



   void BrokerSanityCheck()
   {
      if(!InpBrokerSanityCheck) return;
      Print("=== BROKER SANITY CHECK (v3.27) ===");
      Print("Symbol: ", m_symbol);
      Print("Account currency: ", AccountInfoString(ACCOUNT_CURRENCY));
      Print("Cent account: ", (m_risk.IsCentAccount() ? "YES (auto-detected)" : "NO"));
      Print("Equity (raw): ", AccountInfoDouble(ACCOUNT_EQUITY));
      Print("Equity (USD-eq): ", m_risk.GetEquityUSD());
      Print("Balance (raw): ", AccountInfoDouble(ACCOUNT_BALANCE));
      Print("Balance (USD-eq): ", m_risk.GetBalanceUSD());
      Print("Leverage: 1:", AccountInfoInteger(ACCOUNT_LEVERAGE));
      Print("Volume min/step/max: ",
            SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MIN), " / ",
            SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_STEP), " / ",
            SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MAX));
      Print("Contract size: ", SymbolInfoDouble(m_symbol, SYMBOL_TRADE_CONTRACT_SIZE));
      Print("Tick value: ", SymbolInfoDouble(m_symbol, SYMBOL_TRADE_TICK_VALUE));
      Print("Stops level: ", SymbolInfoInteger(m_symbol, SYMBOL_TRADE_STOPS_LEVEL), " points");
      Print("Current spread: ", SymbolInfoInteger(m_symbol, SYMBOL_SPREAD), " points");



      long spread = SymbolInfoInteger(m_symbol, SYMBOL_SPREAD);
      if(InpMaxSpreadPoints < spread * 1.5)
         Print("WARNING: InpMaxSpreadPoints (", InpMaxSpreadPoints,
               ") is too tight for current broker spread (", spread,
               "). Trades may never open.");
      if(spread > InpHardSpreadWarn)
         Print("WARNING: broker spread (", spread, ") exceeds InpHardSpreadWarn (", InpHardSpreadWarn,
               "). Consider a different broker or session.");
      if(!InpUseStructureOnlyExit && StringFind(m_symbol, "XAU") >= 0 && InpStopLossPoints == 0)
         Print("HINT: XAUUSD detected with ATR-based SL. Consider InpStopLossPoints=200-300 for Gold.");
      if(InpEnableBasketManager)
         Print("NOTE: basket money inputs are in ACCOUNT currency (",
               AccountInfoString(ACCOUNT_CURRENCY), "): TP=", InpBasketTakeProfitMoney,
               " SL=", InpBasketStopLossMoney,
               (m_risk.IsCentAccount() ? " -> these are CENTS on this account." : ""));
      Print("====================================");
   }



   double CalculateRiskVolume(ENUM_SIGNAL signal, double entryPrice, double stopLoss)
   {
      // Diagnostic-only enhancement: retain the existing risk rules, but make the
      // calculated budget, stop distance, raw lots, and broker-minimum risk visible.
      double equity = AccountInfoDouble(ACCOUNT_EQUITY);
      double riskPct = EffectiveRiskPercent();
      double riskMoney = equity * riskPct / 100.0;
      double point = SymbolInfoDouble(m_symbol, SYMBOL_POINT);
      double slDistancePoints = (point > 0.0 && entryPrice > 0.0 && stopLoss > 0.0)
                                ? MathAbs(entryPrice - stopLoss) / point : 0.0;
      string sideText = (signal == SIGNAL_BUY) ? "BUY" : "SELL";



      if(equity <= 0 || riskMoney <= 0 || entryPrice <= 0 || stopLoss <= 0 || entryPrice == stopLoss)
      {
         PrintFormat("[RISK_DIAG REJECT] Invalid inputs: symbol=%s side=%s equity=%.2f effectiveRiskPct=%.3f riskBudget=%.2f entry=%.8f SL=%.8f.",
                     m_symbol, sideText, equity, riskPct, riskMoney, entryPrice, stopLoss);
         return 0.0;
      }



      ENUM_ORDER_TYPE orderType = (signal == SIGNAL_BUY) ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
      double oneLotPnl = 0.0;
      ResetLastError();
      if(!OrderCalcProfit(orderType, m_symbol, 1.0, entryPrice, stopLoss, oneLotPnl))
      {
         int err = GetLastError();
         PrintFormat("[RISK_DIAG REJECT] OrderCalcProfit failed for 1.00 lot: symbol=%s side=%s entry=%.8f SL=%.8f error=%d.",
                     m_symbol, sideText, entryPrice, stopLoss, err);
         return 0.0;
      }



      // A stop-loss should produce a loss for the selected order direction.
      // Reject a stop on the profitable side instead of hiding it with MathAbs().
      if(oneLotPnl >= 0.0)
      {
         PrintFormat("[RISK_DIAG REJECT] SL is not a loss for this order direction: symbol=%s side=%s entry=%.8f SL=%.8f oneLotPnl=%.2f. Check stop placement.",
                     m_symbol, sideText, entryPrice, stopLoss, oneLotPnl);
         return 0.0;
      }



      double oneLotLoss = MathAbs(oneLotPnl);
      if(oneLotLoss <= 0.0)
      {
         PrintFormat("[RISK_DIAG REJECT] 1-lot SL loss is zero: symbol=%s side=%s entry=%.8f SL=%.8f.",
                     m_symbol, sideText, entryPrice, stopLoss);
         return 0.0;
      }



      double rawVolume = riskMoney / oneLotLoss;
      double step = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_STEP);
      double minVol = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MIN);
      double brokerMaxVol = SymbolInfoDouble(m_symbol, SYMBOL_VOLUME_MAX);
      double maxVol = MathMin(brokerMaxVol, InpMaxLotSize);
      PrintFormat("[RISK_DIAG INPUT] symbol=%s side=%s equity=%.2f currency=%s collectionMode=%s effectiveRisk=%.3f%% riskBudget=%.2f entry=%.8f SL=%.8f SLdistance=%.1f points point=%.8f.",
                  m_symbol, sideText, equity, AccountInfoString(ACCOUNT_CURRENCY),
                  (InpAIDataCollectionDemoMode ? "YES" : "NO"), riskPct, riskMoney,
                  entryPrice, stopLoss, slDistancePoints, point);
      PrintFormat("[RISK_DIAG CALC] 1lotStopLoss=%.2f rawLots=%.8f brokerMin=%.8f step=%.8f brokerMax=%.8f inputMaxLot=%.4f effectiveMax=%.8f.",
                  oneLotLoss, rawVolume, minVol, step, brokerMaxVol, InpMaxLotSize, maxVol);



      if(step <= 0 || minVol <= 0 || brokerMaxVol <= 0 || maxVol <= 0 || maxVol < minVol)
      {
         PrintFormat("[RISK_DIAG REJECT] Invalid volume settings: min=%.8f step=%.8f brokerMax=%.8f inputMax=%.8f effectiveMax=%.8f.",
                     minVol, step, brokerMaxVol, InpMaxLotSize, maxVol);
         return 0.0;
      }



      double volume = MathMin(rawVolume, maxVol);
      volume = MathFloor((volume + 1e-12) / step) * step;
      int volDigits = 0;
      double tmpStep = step;
      while(volDigits < 8 && MathAbs(tmpStep - MathRound(tmpStep)) > 1e-8)
      {
         tmpStep *= 10.0;
         volDigits++;
      }
      volume = NormalizeDouble(volume, volDigits);
      if(volume < minVol)
      {
         double minLotPnl = 0.0;
         ResetLastError();
         bool minLotCalcOK = OrderCalcProfit(orderType, m_symbol, minVol, entryPrice, stopLoss, minLotPnl);
         int minLotCalcError = minLotCalcOK ? 0 : GetLastError();
         double minLotLoss = minLotCalcOK ? MathAbs(minLotPnl) : 0.0;
         double minLotRiskPct = (equity > 0.0 && minLotCalcOK) ? (minLotLoss / equity * 100.0) : 0.0;
         double excessOverBudget = minLotCalcOK ? (minLotLoss - riskMoney) : 0.0;
         PrintFormat("[RISK_DIAG REJECT MIN_LOT] rawLots=%.8f roundedLots=%.8f brokerMin=%.8f; volume rounded down below minimum.",
                     rawVolume, volume, minVol);
         if(minLotCalcOK)
            PrintFormat("[RISK_DIAG MIN_LOT_RISK] minLots=%.8f estimatedSLloss=%.2f %s; riskBudget=%.2f; requiredRiskPct=%.3f%%; effectiveRiskPct=%.3f%%; overBudget=%.2f.",
                        minVol, minLotLoss, AccountInfoString(ACCOUNT_CURRENCY), riskMoney, minLotRiskPct, riskPct, excessOverBudget);
         else
            PrintFormat("[RISK_DIAG MIN_LOT_RISK] OrderCalcProfit for broker minimum failed; error=%d. Cannot estimate minimum-lot risk.", minLotCalcError);
         Print("[RISK_DIAG ACTION] Trade skipped; risk cap remains enforced. Do not force broker minimum lot when its estimated stop-loss exceeds the budget.");
         return 0.0;
      }



      double estimatedLoss = 0.0;
      ResetLastError();
      if(!OrderCalcProfit(orderType, m_symbol, volume, entryPrice, stopLoss, estimatedLoss))
      {
         PrintFormat("[RISK_DIAG REJECT] OrderCalcProfit failed for rounded volume %.8f; error=%d.", volume, GetLastError());
         return 0.0;
      }
      if(MathAbs(estimatedLoss) > riskMoney * 1.001)
      {
         PrintFormat("[RISK_DIAG REJECT] Rounded lots exceed budget: lots=%.8f estimatedSLloss=%.2f riskBudget=%.2f.",
                     volume, MathAbs(estimatedLoss), riskMoney);
         return 0.0;
      }
      PrintFormat("[RISK_DIAG ACCEPT] equity=%.2f effectiveRisk=%.3f%% riskBudget=%.2f estimatedSLloss=%.2f lots=%.4f.",
                  equity, riskPct, riskMoney, MathAbs(estimatedLoss), volume);
      return volume;
   }



   bool MakeStopsBrokerSafe(ENUM_SIGNAL signal, double &sl, double &tp)
   {
      double point = SymbolInfoDouble(m_symbol, SYMBOL_POINT);
      int stopsLevel = (int)SymbolInfoInteger(m_symbol, SYMBOL_TRADE_STOPS_LEVEL);
      int freezeLevel = (int)SymbolInfoInteger(m_symbol, SYMBOL_TRADE_FREEZE_LEVEL);
      if(point <= 0) return false;
      double minDistance = (MathMax(stopsLevel,freezeLevel)+1) * point;
      double bid = SymbolInfoDouble(m_symbol, SYMBOL_BID);
      double ask = SymbolInfoDouble(m_symbol, SYMBOL_ASK);
      int digits = (int)SymbolInfoInteger(m_symbol, SYMBOL_DIGITS);
      if(signal == SIGNAL_BUY)
      {
         double maxSL = bid - minDistance;
         if(sl >= maxSL) sl = maxSL;
         if(tp > 0 && tp <= ask + minDistance) tp = ask + minDistance;
      }
      else if(signal == SIGNAL_SELL)
      {
         double minSL = ask + minDistance;
         if(sl <= minSL) sl = minSL;
         if(tp > 0 && tp >= bid - minDistance) tp = bid - minDistance;
      }
      sl = NormalizeDouble(sl, digits);
      if(tp > 0) tp = NormalizeDouble(tp, digits);
      return (sl > 0);
   }



   bool HasOpenPositionInDirection(ENUM_SIGNAL sig)
   {
      return (CountManagedPositions(sig == SIGNAL_BUY ? 1 : -1) > 0);
   }



   bool RateLimitOK()
   {
      if(InpMaxTradesPerMinute <= 0) return true;
      datetime thisMin = TimeCurrent() - (TimeCurrent() % 60);
      if(thisMin != m_currentMinute)
      {
         m_currentMinute = thisMin;
         m_tradesThisMinute = 0;
      }
      return (m_tradesThisMinute < InpMaxTradesPerMinute);
   }



   SSetup PickBestSetup(SSetup &buy, SSetup &sell)
   {
      bool buyOK  = (buy.signal  != SIGNAL_NONE);
      bool sellOK = (sell.signal != SIGNAL_NONE);
      SSetup best;
      if(buyOK && sellOK)
      {
         if(buy.confidence > sell.confidence)      best = buy;
         else if(sell.confidence > buy.confidence) best = sell;
         else { best = buy; best.signal = SIGNAL_NONE; best.reason += "CONFLICT "; }
      }
      else if(buyOK)  best = buy;
      else if(sellOK) best = sell;
      else if(buy.confidence >= sell.confidence) best = buy; 
      else best = sell;
      return best;
   }



public:
   CSMC_EA(void)
   {
      m_running = false; m_paused = false; m_lastBarTime = 0;
      m_lastTradedBarTime = 0;
      m_lastTradeTime = 0;
      m_tradesThisMinute = 0; m_currentMinute = 0;
      m_lastLoggedBuyBar = 0; m_lastLoggedSellBar = 0;
      m_lastLoggedMarketBuyBar = 0; m_lastLoggedMarketSellBar = 0;
      m_cachedATRBarTime = 0; m_cachedATRValue = 0.0;
      m_basketPeakProfit=0.0; m_lastGridTime=0; m_marketRegime="UNKNOWN";
      m_marketBookSubscribed = false;
      m_rawTickLogHandle = INVALID_HANDLE;
      m_domLogHandle = INVALID_HANDLE;
      m_positionStateLogHandle = INVALID_HANDLE;
      m_lastRawTickTimeMsc = 0;
      m_lastPositionStateLogUs = 0;
      m_positionStateRowCounter = 0;
      m_positionStateRowsWritten = 0;
      m_positionStateWriteFailureCount = 0;
      ArrayResize(m_rawTickSignaturesAtCursor, 0);
      m_domSnapshotCounter = 0;
      m_lastDOMObservedMonotonicMs = 0;
      m_lastDOMBookSignature = "";
      m_domDuplicateSkipCount = 0;
      m_domSnapshotWriteCount = 0;
      m_domSnapshotWriteFailureCount = 0;
      m_dataSessionId = "";
      m_lastHistoryRecoveryTime = 0;
      m_tradeExecutionAllowedByMode = false;
      m_fSession = true; m_fATR = true; m_fSpread = true; m_fVolume = true;
      m_lastThrottleKey = ""; m_lastThrottleBar = 0;
      m_hasPendingEntrySetup=false; m_pendingEntryOrderTicket=0;
      m_deferredOpeningPositionId=0; m_deferredOpeningDealTicket=0;
      m_deferredOpeningOrderTicket=0; m_deferredOpeningDealPrice=0.0; m_deferredOpeningDealTime=0;



      m_logSMA20Handle = INVALID_HANDLE;
      m_logSMA50Handle = INVALID_HANDLE;
      m_logEMA20Handle = INVALID_HANDLE;
      m_logEMA50Handle = INVALID_HANDLE;
      m_logRSIHandle = INVALID_HANDLE;
      m_logMACDHandle = INVALID_HANDLE;
   }



   bool Init()
   {
      m_symbol = _Symbol;
      m_point  = SymbolInfoDouble(m_symbol, SYMBOL_POINT);
      m_digits = (int)SymbolInfoInteger(m_symbol, SYMBOL_DIGITS);
      m_tradeExecutionAllowedByMode = (!InpAIDataCollectionDemoMode || IsStrategyTester() || IsDemoTradingAccount());



      // Create/validate the CSV before indicator initialization or any trading logic.
      // This makes a header-only file available even if there are no qualifying trade signals.
      if(InpEnableAILogging && !((bool)MQLInfoInteger(MQL_OPTIMIZATION)))
      {
         int startupLog=INVALID_HANDLE;
         if(!OpenAILogFile(startupLog))
         {
            Print("AI logger FATAL: CSV could not be created/validated. Expected path: ",AILogAbsolutePath(),
                  ". Fix the logger error before collecting data; EA initialization will stop to prevent silent logging failure.");
            return false;
         }
         FileFlush(startupLog);
         FileClose(startupLog);
         Print("AI logger READY. CSV path: ",AILogAbsolutePath());
      }
      else if(InpEnableAILogging && (bool)MQLInfoInteger(MQL_OPTIMIZATION))
      {
         Print("AI logger: disabled during optimization. Run a single Strategy Tester pass to capture a clean CSV.");
      }



      m_dataSessionId = TimeToString(TimeLocal(), TIME_DATE|TIME_SECONDS) + "_" + (string)GetMicrosecondCount();
      if(InpEnableAILogging && !(bool)MQLInfoInteger(MQL_OPTIMIZATION) && InpEnableRawTickLogging)
      {
         string tickHeaders[13] = {"session_id","time_msc","server_time","utc_time","symbol","bid","ask","last","volume","volume_real","flags","spread_points","utc_conversion_status"};
         if(!OpenAuxCSV(RawTickLogFileName(), tickHeaders, m_rawTickLogHandle))
         {
            Print("AI raw-tick logger FATAL: cannot create/validate ",AuxLogAbsolutePath(RawTickLogFileName()),
                  ". Fix this before collecting a complete dataset.");
            return false;
         }
         MqlTick initialTick;
         ZeroMemory(initialTick);
         if(SymbolInfoTick(m_symbol, initialTick) && initialTick.time_msc > 0)
         {
            m_lastRawTickTimeMsc = initialTick.time_msc;
            RememberTickSignature(TickSignature(initialTick));
         }
         Print("AI raw-tick logger READY (live ticks from attach time). Path: ",AuxLogAbsolutePath(RawTickLogFileName()));
         Print("WARNING: embedded CopyTicks collection can pause this EA while MT5 synchronizes tick history. Prefer the separate SMC_AI_RawTickLogger EA for live collection.");
      }
      if(InpEnableAILogging && !(bool)MQLInfoInteger(MQL_OPTIMIZATION) && InpEnableDOMLevelLogging)
      {
         string domHeaders[13] = {"session_id","snapshot_id","observed_server_time","observed_utc_time","observed_monotonic_ms","reference_tick_time_msc","reference_tick_time_server","reference_tick_time_utc","symbol","level_count","observed_utc_conversion_status","reference_tick_utc_conversion_status","levels_compact"};
         if(!OpenAuxCSV(DOMLogFileName(), domHeaders, m_domLogHandle))
         {
            Print("AI DOM logger FATAL: cannot create/validate ",AuxLogAbsolutePath(DOMLogFileName()),
                  ". Fix this before collecting a complete dataset.");
            if(m_rawTickLogHandle != INVALID_HANDLE) { FileClose(m_rawTickLogHandle); m_rawTickLogHandle = INVALID_HANDLE; }
            return false;
         }
         Print("AI DOM snapshot logger READY (v3 compact schema; one row per changed book state). Path: ",AuxLogAbsolutePath(DOMLogFileName()));
         Print("AI DOM timestamps: reference_tick_time_msc is raw MqlTick.time_msc for exact tick-file joins; reference_tick_time_utc is offset-derived/estimated and may be blank if unverified. levels_compact preserves each level as index|type|side|price|volume|volume_real separated by semicolons.");
      }



      if(InpEnableAILogging && !(bool)MQLInfoInteger(MQL_OPTIMIZATION) && InpEnablePositionStateLogging)
      {
         string positionStateHeaders[64] = {
            "session_id","snapshot_row_id","reference_tick_time_msc","snapshot_server_time","snapshot_utc_time",
            "utc_conversion_status","symbol","position_id","position_ticket","magic","direction","volume",
            "position_open_time_server","position_open_time_utc","age_seconds","entry_price","bid","ask","mark_price",
            "stop_loss","take_profit","spread_points","floating_profit","floating_swap","floating_profit_plus_swap",
            "account_currency","points_from_entry","atr_14","rsi_14","macd_main","macd_signal","sma_20","sma_50",
            "ema_20","ema_50","feature_bar_open_server","feature_bar_open_utc","feature_open","feature_high",
            "feature_low","feature_close","feature_tick_volume","feature_real_volume",
            "feature_vwap_20_tickvol","feature_shift","market_regime",
            "exit_policy","exit_opposite_choch","exit_opposite_bos","structure_exit_signal",
            "label_status","commission_cumulative","deal_fee_cumulative","position_deal_count","commission_history_status",
            "account_margin_used","account_free_margin","account_margin_level_pct","account_leverage",
            "position_margin_estimate","position_margin_estimate_status","floating_net_estimate_before_future_close_costs",
            "h4_bias_trend","m30_confirm_trend"
         };
         if(!OpenAuxCSV(PositionStateLogFileName(), positionStateHeaders, m_positionStateLogHandle))
         {
            Print("AI position-state logger ERROR: cannot create/validate ",AuxLogAbsolutePath(PositionStateLogFileName()),
                  ". EXIT AI training data will be incomplete until this is fixed.");
         }
         else
         {
            Print("AI position-state v4 logger READY. Path: ",AuxLogAbsolutePath(PositionStateLogFileName()),
                  " | interval_sec=",MathMax(1,InpPositionStateIntervalSec),
                  " | one row per matching open position per quote interval.");
         }
      }
      else if(InpEnablePositionStateLogging && !InpEnableAILogging)
      {
         Print("AI position-state logger OFF because InpEnableAILogging=false.");
      }
      else if(InpEnablePositionStateLogging && (bool)MQLInfoInteger(MQL_OPTIMIZATION))
      {
         Print("AI position-state logger is disabled during optimization to avoid concurrent CSV writes.");
      }



      if(InpAIDataCollectionDemoMode && !m_tradeExecutionAllowedByMode)
         Print("COLLECTION MODE SAFETY: live/non-demo account detected. MARKET/CANDIDATE logging remains on, but new orders are blocked.");
      else if(InpAIDataCollectionDemoMode)
         Print("COLLECTION MODE: tester/demo only; H4 bias + M30 trend confirmation REQUIRED; M15 is the only entry timeframe; effective confidence threshold <= ",EffectiveMinConfidence(),
               ", tick-volume gate OFF. Structure-only exit remains active; broker SL/TP/trailing/basket/time exits are OFF.");



      m_marketBookSubscribed = (InpEnableAILogging && MarketBookAdd(m_symbol));
      if(InpEnableAILogging && !m_marketBookSubscribed)
         Print("AI logger: broker/tester did not provide Market Depth for ", m_symbol,
               "; order-book volume fields will stay blank (not fabricated).");



      if(!m_analyzerHTF.Init(m_symbol, SMC_BIAS_TF, InpATRPeriod)) return false;
      // M30 trend confirmation is mandatory for every new entry.
      if(!m_analyzerConfirmTF.Init(m_symbol, SMC_CONFIRM_TF, InpATRPeriod)) return false;
      if(!m_analyzerEntry.Init(m_symbol, SMC_ENTRY_TF, InpATRPeriod)) return false;



      m_logSMA20Handle = iMA(m_symbol, SMC_ENTRY_TF, 20, 0, MODE_SMA, PRICE_CLOSE);
      m_logSMA50Handle = iMA(m_symbol, SMC_ENTRY_TF, 50, 0, MODE_SMA, PRICE_CLOSE);
      m_logEMA20Handle = iMA(m_symbol, SMC_ENTRY_TF, 20, 0, MODE_EMA, PRICE_CLOSE);
      m_logEMA50Handle = iMA(m_symbol, SMC_ENTRY_TF, 50, 0, MODE_EMA, PRICE_CLOSE);
      m_logRSIHandle   = iRSI(m_symbol, SMC_ENTRY_TF, 14, PRICE_CLOSE);
      m_logMACDHandle  = iMACD(m_symbol, SMC_ENTRY_TF, 12, 26, 9, PRICE_CLOSE);



      if(m_logSMA20Handle == INVALID_HANDLE ||
         m_logSMA50Handle == INVALID_HANDLE || m_logEMA20Handle == INVALID_HANDLE ||
         m_logEMA50Handle == INVALID_HANDLE || m_logRSIHandle == INVALID_HANDLE ||
         m_logMACDHandle == INVALID_HANDLE)
      {
         Print("Failed to create logging indicator handles.");
         return false;
      }



      m_risk.Init(InpMagic, m_symbol, InpMaxOpenTrades, InpMaxDailyTrades,
                  InpMaxDailyLossPct, InpMaxDrawdownPct, InpAllowCentAccount);
      // Demo collection can bypass the account risk gates; retain the measured equity history
      // rather than resetting a baseline that is not used for entry permission in this mode.



      m_trader.Init(InpMagic, m_symbol, InpProfitTrigger, InpLockProfit,
                    InpTrailingDistance, InpTrailingStep,
                    InpMaxTradeMinutes, InpCloseOnBreakEven);



      if(InpEnableAILogging && !(bool)MQLInfoInteger(MQL_OPTIMIZATION))
      {
         int logCheck=INVALID_HANDLE;
         if(OpenAILogFile(logCheck))
         {
            FileClose(logCheck);
            LoadLoggedPositionIds();
            RecoverHistoricalEntriesAndResults(true);
            m_lastHistoryRecoveryTime=TimeCurrent();
         }
      }



      m_notify.Init(InpEnableAlerts, InpEnablePush, InpEnableEmail);



      m_dash.Init(InpDashX, InpDashY, InpDashBg, InpDashText, InpDashAccent, InpDashGood, InpDashBad);
      if(InpShowDashboard)
      {
         m_dash.Create();
         m_dash.CreateButtons();
      }



      m_lastTradedBarTime = 0;
      m_lastTradeTime = 0;
      m_tradesThisMinute = 0;
      m_currentMinute = 0;
      // The logger restored prior bar keys from CSV. If this is a fresh file, the current bar is logged on first scan.
      m_running = true;



      Print("SMC/ICT Scalper v3.32 MTF M15 Collection initialized on ", m_symbol,
            " | BiasTF=",EnumToString(SMC_BIAS_TF),
            " | ConfirmTF=",EnumToString(SMC_CONFIRM_TF),
            " | EntryTF=",EnumToString(SMC_ENTRY_TF),
            " | M30Confirm=ON",
            " | MinConf(input/effective)=", InpMinConfidence,"/",EffectiveMinConfidence(),
            " | DemoCollectionMode=",(InpAIDataCollectionDemoMode?"ON":"OFF"),
            " | NewTradesAllowed=",(m_tradeExecutionAllowedByMode?"YES":"NO"),
            " | SpreadMax=", InpMaxSpreadPoints,
            " | HTFFilter(effective)=", (EffectiveUseHTFTrendFilter()?"ON":"OFF"),
            " | RiskPerTrade(effective)=", DoubleToString(EffectiveRiskPercent(),2), "%",
            " | Cent=", (m_risk.IsCentAccount()?"YES":"NO"),
            " | ExitMode=", (InpUseStructureOnlyExit?"STRUCTURE_ONLY":"LEGACY_TRAILING"),
            " | OppositeCHoCHExit=", (InpExitOnOppositeCHoCH?"ON":"OFF"),
            " | OppositeBOSExit=", (InpExitOnOppositeBOS?"ON":"OFF"),
            " | DemoRiskBypass=", ((InpAIDataCollectionDemoMode && InpBypassRiskLimitsInDemoCollection)?"ON":"OFF"),
            " | Basket=", (InpEnableBasketManager?"ON":"OFF"),
            " | Grid=", (InpEnableGrid?"ON":"OFF"),
            " | AI CSV=", (InpEnableAILogging?AILogFileName():"OFF"),
            " | CSV absolute path=",(InpEnableAILogging?AILogAbsolutePath():"OFF"),
            " | Raw ticks=",((InpEnableAILogging && InpEnableRawTickLogging)?AuxLogAbsolutePath(RawTickLogFileName()):"OFF"),
            " | DOM levels=",((InpEnableAILogging && InpEnableDOMLevelLogging)?AuxLogAbsolutePath(DOMLogFileName()):"OFF"),
            " | Position state=",((InpEnableAILogging && InpEnablePositionStateLogging && m_positionStateLogHandle!=INVALID_HANDLE)?AuxLogAbsolutePath(PositionStateLogFileName()):"OFF"),
            " | Location=",(InpAIUseCommonFiles?"Terminal Common\\Files":"MQL5\\Files"));



      if(InpMinConfidence < 40)
         Print("WARNING: InpMinConfidence=", InpMinConfidence,
               " lets weak signals trade. Validate in Strategy Tester.");
      if(InpMaxDailyTrades > 100)
         Print("WARNING: InpMaxDailyTrades=", InpMaxDailyTrades, " is effectively no daily trade limit.");



      if(InpUseStructureOnlyExit)
         Print("COLLECTION EXIT MODE: broker SL/TP, trailing stop, profit lock, time exit and basket exits are NOT used. Positions close on opposite CHoCH"+
               (InpExitOnOppositeBOS ? " or opposite BOS." : "."));
      if(InpAIDataCollectionDemoMode && InpBypassRiskLimitsInDemoCollection &&
         (IsStrategyTester() || IsDemoTradingAccount()))
         Print("COLLECTION RISK MODE: max-open, max-daily-trades, daily-loss and peak-drawdown entry gates are bypassed. Fixed lot and hard lot cap remain active.");
      BrokerSanityCheck();
      return true;
   }



   void Deinit()
   {
      m_dash.Destroy();
      if(m_rawTickLogHandle != INVALID_HANDLE) { FileFlush(m_rawTickLogHandle); FileClose(m_rawTickLogHandle); m_rawTickLogHandle = INVALID_HANDLE; }
      if(m_domLogHandle != INVALID_HANDLE) { FileFlush(m_domLogHandle); FileClose(m_domLogHandle); m_domLogHandle = INVALID_HANDLE; }
      if(m_positionStateLogHandle != INVALID_HANDLE)
      {
         FileFlush(m_positionStateLogHandle);
         FileClose(m_positionStateLogHandle);
         m_positionStateLogHandle = INVALID_HANDLE;
         Print("AI position-state v4 logger summary: rows_written=",m_positionStateRowsWritten,
               " write_failures=",m_positionStateWriteFailureCount,
               " file=",AuxLogAbsolutePath(PositionStateLogFileName()));
      }
      if(m_marketBookSubscribed) { MarketBookRelease(m_symbol); m_marketBookSubscribed = false; }
      if(InpEnableDOMLevelLogging)
         Print("AI DOM logger summary: snapshots_written=",m_domSnapshotWriteCount,
               " unchanged_snapshots_skipped=",m_domDuplicateSkipCount,
               " write_failures=",m_domSnapshotWriteFailureCount,
               " file=",AuxLogAbsolutePath(DOMLogFileName()));
      if(m_logSMA20Handle   != INVALID_HANDLE) IndicatorRelease(m_logSMA20Handle);
      if(m_logSMA50Handle   != INVALID_HANDLE) IndicatorRelease(m_logSMA50Handle);
      if(m_logEMA20Handle   != INVALID_HANDLE) IndicatorRelease(m_logEMA20Handle);
      if(m_logEMA50Handle   != INVALID_HANDLE) IndicatorRelease(m_logEMA50Handle);
      if(m_logRSIHandle     != INVALID_HANDLE) IndicatorRelease(m_logRSIHandle);
      if(m_logMACDHandle    != INVALID_HANDLE) IndicatorRelease(m_logMACDHandle);
      Print("SMC/ICT Scalper v3.32 deinitialized.");
   }



   void OnBookEvent(const string &symbol)
   {
      if(!m_running || symbol != m_symbol) return;
      LogDOMSnapshot();
   }



   void OnTick()
   {
      if(!m_running) return;
      CollectRawTicks();
      // Capture the state before this tick's management logic can close or modify the position.
      LogOpenPositionStates();
      // Resolve a just-opened position on later ticks if broker history synchronization lagged.
      if(m_hasPendingEntrySetup)
      {
         long resolved=m_trader.GetLastPositionId();
         if(resolved<=0 && m_deferredOpeningPositionId>0) resolved=m_deferredOpeningPositionId;
         if(resolved>0)
         {
            ulong dticket=(m_deferredOpeningDealTicket>0 ? m_deferredOpeningDealTicket : m_trader.GetLastDealTicket());
            ulong oticket=(m_deferredOpeningOrderTicket>0 ? m_deferredOpeningOrderTicket : m_trader.GetLastOrderTicket());
            datetime opent=(m_deferredOpeningDealTime>0 ? m_deferredOpeningDealTime : m_trader.GetLastDealTime());
            double dprice=(m_deferredOpeningDealPrice>0.0 ? m_deferredOpeningDealPrice : m_trader.GetLastDealPrice());
            if(LogOpenedPositionForId(m_pendingEntrySetup,resolved,dticket,oticket,opent,dprice,false))
            {
               m_hasPendingEntrySetup=false; m_pendingEntryOrderTicket=0;
               m_deferredOpeningPositionId=0; m_deferredOpeningDealTicket=0; m_deferredOpeningOrderTicket=0;
            }
         }
      }
      if(InpEnableAILogging && !(bool)MQLInfoInteger(MQL_OPTIMIZATION) &&
         (m_lastHistoryRecoveryTime==0 || TimeCurrent()-m_lastHistoryRecoveryTime>=60))
      {
         RecoverHistoricalEntriesAndResults(false);
         m_lastHistoryRecoveryTime=TimeCurrent();
      }
      if(InpUseStructureOnlyExit)
      {
         ManageStructureExits();
      }
      else
      {
         // Legacy fallback: individual trailing/time exit plus basket management.
         m_trader.ManagePositions();
         ManageBasket();
      }
      // Paused mode may still log data, but must never add new grid orders.
      if(!m_paused) ManageControlledGrid();



      static datetime lastStats = 0;
      if(TimeCurrent() - lastStats > 5)
      {
         m_risk.UpdateStats();
         lastStats = TimeCurrent();
      }



      static datetime lastDash = 0;
      if(TimeCurrent() - lastDash >= 1)
      {
         UpdateDashboard();
         lastDash = TimeCurrent();
      }



      if(m_paused && !InpLogWhilePaused) return;



      datetime barTime = (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE);
      bool newBar = (barTime != m_lastBarTime);



      static datetime lastScan = 0;
      int scanInterval = InpScanIntervalSec > 0 ? InpScanIntervalSec : 5;
      bool intraBarScan = (TimeCurrent() - lastScan >= scanInterval);



      if(!newBar && !intraBarScan) return;



      if(newBar) m_lastBarTime = barTime;
      lastScan = TimeCurrent();



      // Analyze/log first. RunAnalysis receives the new-bar flag so the MARKET snapshot
      // is built from real computed features, not placeholder zeros.
      RunAnalysis(newBar, barTime);
   }



   void RunAnalysis(bool isNewBar, datetime barTime)
   {
      // Keep logged regime current even when no direction reaches the execution stage.
      m_marketRegime = InpUseRegimeFilter ? DetectMarketRegime() : "FILTER_OFF";
      SSetup buySetup  = EvaluateSetup(SIGNAL_BUY);
      SSetup sellSetup = EvaluateSetup(SIGNAL_SELL);
      // Retry snapshot writes on later scans of the same bar if a previous file operation failed.
      // Per-direction bar keys prevent duplicate successful rows.
      LogMarketSnapshotOncePerBar(barTime, buySetup, sellSetup);
      datetime candidateBar = (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE);
      LogCandidateOncePerBar(buySetup, SIGNAL_BUY, candidateBar);
      LogCandidateOncePerBar(sellSetup, SIGNAL_SELL, candidateBar);



      SSetup best = PickBestSetup(buySetup, sellSetup);
      m_lastSetup = best;



      // Pausing stops new trades but, by default, does not stop data collection.
      if(m_paused) return;



      // Collection mode is intentionally restricted to Strategy Tester or demo accounts.
      // On a live account it continues logging MARKET/CANDIDATE rows, but cannot open new trades.
      if(InpAIDataCollectionDemoMode && !m_tradeExecutionAllowedByMode)
      {
         LogThrottled("demo_live_block", "SMC collection mode: new trades are blocked on non-demo/live accounts; CSV logging continues.");
         return;
      }



      if(!CanOpenNewTrade())
      {
         LogThrottled("risk", "SMC Scalper: Cannot open trade - risk limits reached (or not in demo/tester collection mode).");
         return;
      }
      if(!RateLimitOK())
      {
         LogThrottled("rate", StringFormat("SMC Scalper: Rate limit reached (%d trades/min). Skipping.", InpMaxTradesPerMinute));
         return;
      }



      if(best.signal != SIGNAL_NONE && !RegimeAllowsNewEntry()) return;



      if(best.signal == SIGNAL_NONE || best.confidence < EffectiveMinConfidence())
      {
         LogThrottled("notrade", StringFormat("SMC Scalper: No trade. Best confidence: %d%% (threshold %d%%) %s",
                      best.confidence, EffectiveMinConfidence(), best.reason));
         return;
      }



      if(InpOneTradePerBar)
      {
         datetime currentBar = (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE);
         if(currentBar == m_lastTradedBarTime)
         {
            LogThrottled("onebar", "SMC Scalper: Already traded on this bar. Skipping.");
            return;
         }
      }



      if(InpOneTradePerDirection && HasOpenPositionInDirection(best.signal))
      {
         LogThrottled("onedir", StringFormat("SMC Scalper: Already have an open %s position. Skipping.",
                      (best.signal == SIGNAL_BUY ? "BUY" : "SELL")));
         return;
      }



      if(InpCooldownSeconds > 0 && (TimeCurrent() - m_lastTradeTime < InpCooldownSeconds))
      {
         LogThrottled("cooldown", StringFormat("SMC Scalper: Cooldown active. Waiting %d sec.",
                      (int)(InpCooldownSeconds - (TimeCurrent() - m_lastTradeTime))));
         return;
      }



      CloseOppositePositions(best.signal);
      ExecuteTrade(best);
   }



   SSetup EvaluateSetup(ENUM_SIGNAL signal)
   {
      SSetup s;
      s.signal = SIGNAL_NONE;
      s.confidence = 0;
      s.bos = false; s.choch = false; s.liqSweep = false; s.orderBlock = false;
      s.fvg = false; s.premDisc = false; s.htfAlign = false;
      s.entryPrice = 0; s.stopLoss = 0; s.takeProfit = 0;
      s.reason = "";
      s.filterHTFPass = false; s.filterSpreadPass = false; s.filterATRPass = false;
      s.filterSessionPass = false; s.filterVolumePass = false; s.filtersPass = false;
      s.confidencePass = false; s.setupEligible = false;



      bool bullish = (signal == SIGNAL_BUY);
      s.bos      = m_analyzerEntry.DetectBOS(bullish);
      s.choch    = m_analyzerEntry.DetectCHoCH(bullish);
      s.liqSweep = m_analyzerEntry.DetectLiquiditySweep(bullish);



      double obHigh = 0, obLow = 0;
      s.orderBlock = m_analyzerEntry.DetectOrderBlock(bullish, obHigh, obLow);
      s.fvg        = m_analyzerEntry.DetectFVG(bullish);



      bool inDiscount = false, inPremium = false;
      m_analyzerEntry.DetectPremiumDiscount(bullish, inDiscount, inPremium);
      s.premDisc = bullish ? inDiscount : inPremium;



      int htfTrend = m_analyzerHTF.GetHTFTrend();
      int confirmTrend = m_analyzerConfirmTF.GetHTFTrend();
      s.htfAlign = IsSignalAlignedWithMarketTrend(signal);
      if(htfTrend == 0) s.reason += "H4_BIAS_UNAVAILABLE ";
      else if((bullish && htfTrend != 1) || (!bullish && htfTrend != -1)) s.reason += "H4_BIAS_MISMATCH ";
      if(confirmTrend == 0) s.reason += "M30_TREND_UNAVAILABLE ";
      else if(confirmTrend != htfTrend) s.reason += "M30_TREND_MISMATCH ";



      // Feature score is calculated regardless of filters so candidate rows preserve the raw setup evidence.
      int conf = 0;
      if(s.bos)        { conf += W_BOS;        s.reason += "BOS "; }
      if(s.choch)      { conf += W_CHoCH;      s.reason += "CHoCH "; }
      if(s.liqSweep)   { conf += W_LiqSweep;   s.reason += "LiqSweep "; }
      if(s.orderBlock) { conf += W_OrderBlock; s.reason += "OB "; }
      if(s.fvg)        { conf += W_FVG;        s.reason += "FVG "; }
      if(s.premDisc)   { conf += W_PremDisc;   s.reason += "PremDisc "; }
      if(s.htfAlign)   { conf += W_HTFAlign;   s.reason += "HTF "; }
      s.confidence = (int)MathMax(0, MathMin(100, conf));
      int effectiveMinConfidence = EffectiveMinConfidence();
      bool effectiveVolumeFilter = EffectiveUseVolumeFilter();
      s.confidencePass = (s.confidence >= effectiveMinConfidence);



      bool spreadOK = CFilterManager::SpreadOK(m_symbol, InpMaxSpreadPoints);
      bool atrOK = true;
      if(InpUseATRFilter) atrOK = m_analyzerEntry.ATRVolatilityOK(20, 0.5);
      bool sessionOK = true;
      if(InpUseSessions)
         sessionOK = CFilterManager::SessionAllowed(ServerGMTOffsetHours(),
                        InpTradeSydney, InpTradeTokyo, InpTradeLondon, InpTradeNewYork);
      bool volumeOK = CFilterManager::VolumeOK(m_symbol, SMC_ENTRY_TF);



      s.filterHTFPass = s.htfAlign;
      s.filterSpreadPass = spreadOK;
      s.filterATRPass = atrOK;
      s.filterSessionPass = sessionOK;
      s.filterVolumePass = volumeOK;
      m_fSession = sessionOK; m_fATR = atrOK; m_fSpread = spreadOK; m_fVolume = volumeOK;



      s.filtersPass = (s.filterHTFPass &&
                       (!InpUseSpreadFilter || s.filterSpreadPass) &&
                       (!InpUseATRFilter || s.filterATRPass) &&
                       (!InpUseSessions || s.filterSessionPass) &&
                       (!effectiveVolumeFilter || s.filterVolumePass));
      if(!s.filterHTFPass) s.reason += "MTF_TREND_FILTER_BLOCK ";
      if(InpUseSpreadFilter && !s.filterSpreadPass) s.reason += "SPREAD_FILTER_BLOCK ";
      if(InpUseATRFilter && !s.filterATRPass) s.reason += "ATR_FILTER_BLOCK ";
      if(InpUseSessions && !s.filterSessionPass) s.reason += "SESSION_FILTER_BLOCK ";
      if(effectiveVolumeFilter && !s.filterVolumePass) s.reason += "VOLUME_FILTER_BLOCK ";
      if(!s.filtersPass) return s;
      if(!s.confidencePass) { s.reason += "LOW_CONFIDENCE "; return s; }



      double price = bullish ? SymbolInfoDouble(m_symbol, SYMBOL_ASK)
                             : SymbolInfoDouble(m_symbol, SYMBOL_BID);
      s.entryPrice = price;

      if(InpUseStructureOnlyExit)
      {
         // No initial broker Stop Loss or Take Profit in Entry/Exit AI collection mode.
         // Exit decisions are handled by ManageStructureExits() using confirmed SMC structure.
         s.stopLoss = 0.0;
         s.takeProfit = 0.0;
         s.signal = signal;
         s.setupEligible = true;
         return s;
      }

      double atr = m_analyzerEntry.GetATR(1);
      double slDist = CalculateStopDistance(atr);
      if(slDist <= 0.0)
      {
         s.reason += "ATR_UNAVAILABLE ";
         static datetime lastATRWarning = 0;
         if(TimeCurrent() - lastATRWarning >= 60)
         {
            Print("SMC Scalper: ATR unavailable for ", m_symbol,
                  "; skipping entry to avoid unsafe fallback Stop Loss. Check indicator/history data.");
            lastATRWarning = TimeCurrent();
         }
         return s;
      }

      if(bullish) s.stopLoss = NormalizeDouble(price - slDist, m_digits);
      else        s.stopLoss = NormalizeDouble(price + slDist, m_digits);
      s.takeProfit = CalculateTakeProfitPrice(signal, price, slDist);
      s.signal = signal;
      s.setupEligible = true;
      return s;
   }



   void ExecuteTrade(SSetup &s)
   {
      if(s.signal == SIGNAL_NONE) return;
      if(!CanOpenNewTrade()) return;
      if(!RateLimitOK()) return;



      if(InpUseSpreadFilter && !CFilterManager::SpreadOK(m_symbol, InpMaxSpreadPoints))
      {
         Print("SMC Scalper: Spread too high at execution.");
         return;
      }



      string comment = StringFormat("SMC %d%%", s.confidence);
      double sl = (InpUseStructureOnlyExit ? 0.0 : s.stopLoss);
      double tp = (InpUseStructureOnlyExit ? 0.0 : s.takeProfit);
      if(!InpUseStructureOnlyExit && !MakeStopsBrokerSafe(s.signal, sl, tp))
      {
         Print("SMC Scalper: Trade skipped because valid broker stops could not be calculated.");
         return;
      }
      double entryPrice = (s.signal == SIGNAL_BUY) ? SymbolInfoDouble(m_symbol, SYMBOL_ASK)
                                                   : SymbolInfoDouble(m_symbol, SYMBOL_BID);
     double volume = NormalizeVolumeToStep(InpFixedLotSize);



    if(volume <= 0.0)
    {
   Print("SMC Scalper: Invalid fixed lot size.");
   return;
     }



      bool ok = m_trader.OpenTrade(s.signal, volume, sl, tp, comment);



      if(ok)
      {
         // Keep the actual execution price. In structure-only mode SL/TP remain zero by design.
         if(m_trader.GetLastDealPrice() > 0.0) s.entryPrice = m_trader.GetLastDealPrice();
         s.stopLoss = sl;
         s.takeProfit = tp;
         LogOpenedPosition(s);
         m_risk.RegisterTrade();
         m_tradesThisMinute++;
         m_lastTradedBarTime = (datetime)SeriesInfoInteger(m_symbol, SMC_ENTRY_TF, SERIES_LASTBAR_DATE);
         m_lastTradeTime     = TimeCurrent();



         string dir = (s.signal == SIGNAL_BUY) ? "BUY" : "SELL";
         m_notify.Send(StringFormat("[SMC Scalper] %s %s opened. Confidence: %d%% | %s",
                      m_symbol, dir, s.confidence, s.reason));
         Print("SMC Scalper: Trade opened ", dir, " conf=", s.confidence,
               " lots=", DoubleToString(volume, 4), " TP=", tp, " SL=", sl,
               " (this minute: ", m_tradesThisMinute, ")");
      }
      else
      {
         Print("SMC Scalper: Trade execution failed (see retcode above).");
      }
   }



   void UpdateDashboard()
   {
      if(!InpShowDashboard || !m_dash.IsVisible()) return;



      long spread = SymbolInfoInteger(m_symbol, SYMBOL_SPREAD);
      double atr  = m_analyzerEntry.GetATR();
      int htfTrend = m_analyzerHTF.GetHTFTrend();
      int confirmTrend = m_analyzerConfirmTF.GetHTFTrend();
      string trendStr = (htfTrend == 1) ? "H4 BULLISH" : (htfTrend == -1) ? "H4 BEARISH" : "H4 UNKNOWN";
      trendStr += (confirmTrend == htfTrend && htfTrend != 0 ? " / M30 ALIGNED" : " / M30 NOT ALIGNED");
      if(m_marketRegime!="" && m_marketRegime!="UNKNOWN") trendStr += " / " + m_marketRegime;



      string sessionStr = "OFF";
      ENUM_SESSION ses = CFilterManager::GetCurrentSession(ServerGMTOffsetHours());
      if(ses == SESSION_SYDNEY)      sessionStr = "Sydney";
      else if(ses == SESSION_TOKYO)  sessionStr = "Tokyo";
      else if(ses == SESSION_LONDON) sessionStr = "London";
      else if(ses == SESSION_NEWYORK) sessionStr = "New York";



      string tfStr = "";
      switch(SMC_ENTRY_TF)
      {
         case PERIOD_M15: tfStr = "M15"; break;
         default:         tfStr = "M15"; break;
      }



      string sigStr = "NONE";
      if(m_lastSetup.signal == SIGNAL_BUY)  sigStr = "BUY";
      else if(m_lastSetup.signal == SIGNAL_SELL) sigStr = "SELL";



      int openTrades = m_risk.CountOpenPositions();
      double floatingPL = m_trader.GetFloatingPL();



      static datetime lastPL = 0;
      static double   todayPL = 0.0;
      if(TimeCurrent() - lastPL >= 5)
      {
         lastPL = TimeCurrent();
         MqlDateTime dts;
         TimeToStruct(TimeCurrent(), dts);
         dts.hour = 0; dts.min = 0; dts.sec = 0;
         HistorySelect(StructToTime(dts), TimeCurrent());
         todayPL = 0.0;
         for(int i = 0; i < HistoryDealsTotal(); i++)
         {
            ulong t = HistoryDealGetTicket(i);
            if(t == 0) continue;
            if(HistoryDealGetInteger(t, DEAL_MAGIC) != (long)InpMagic) continue;
            if(HistoryDealGetString(t, DEAL_SYMBOL) != m_symbol) continue;
            if(HistoryDealGetInteger(t, DEAL_ENTRY) != DEAL_ENTRY_OUT) continue;
            todayPL += HistoryDealGetDouble(t, DEAL_PROFIT) +
                       HistoryDealGetDouble(t, DEAL_SWAP) +
                       HistoryDealGetDouble(t, DEAL_COMMISSION);
         }
      }



      string sessionF = InpUseSessions      ? (m_fSession ? "OK" : "BLOCKED") : "OFF";
      string atrF     = InpUseATRFilter     ? (m_fATR     ? "OK" : "LOW")     : "OFF";
      string spreadF  = InpUseSpreadFilter  ? (m_fSpread  ? "OK" : "HIGH")    : "OFF";
      string volF     = InpUseVolumeFilter  ? (m_fVolume  ? "OK" : "LOW")     : "OFF";



      m_dash.Update(
         m_paused ? "PAUSED" : "RUNNING",
         m_symbol, tfStr, sessionStr,
         (double)spread, atr, trendStr,
         BoolStr(m_lastSetup.bos), BoolStr(m_lastSetup.choch),
         BoolStr(m_lastSetup.liqSweep), BoolStr(m_lastSetup.orderBlock),
         BoolStr(m_lastSetup.fvg), BoolStr(m_lastSetup.premDisc),
         BoolStr(m_lastSetup.htfAlign), m_lastSetup.confidence,
         sigStr, openTrades, floatingPL, todayPL,
         m_risk.GetTotalTrades(), m_risk.GetWinRate(),
         m_risk.GetConsecWins(), m_risk.GetConsecLosses(),
         EffectiveRiskPercent(), m_risk.GetDailyDDPct(), m_risk.GetOverallDDPct(),
         InpMaxOpenTrades - openTrades,
         sessionF, atrF, spreadF, volF);
   }



   void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
   {
      if(id != CHARTEVENT_OBJECT_CLICK) return;
      if(StringFind(sparam, "SMC_Btn") != 0) return;



      if(sparam == "SMC_Btn0")      { m_paused = false; Print("SMC Scalper: Started."); }
      else if(sparam == "SMC_Btn1") { m_paused = true;  Print("SMC Scalper: Paused."); }
      else if(sparam == "SMC_Btn2") { m_trader.CloseAll(7);      Print("SMC Scalper: Closed all trades."); }
      else if(sparam == "SMC_Btn3") { m_trader.CloseByType(0,7);  Print("SMC Scalper: Closed buy trades."); }
      else if(sparam == "SMC_Btn4") { m_trader.CloseByType(1,7);  Print("SMC Scalper: Closed sell trades."); }
      else if(sparam == "SMC_Btn5") { m_risk.ResetEquityRiskBaseline(); }



      for(int i = 0; i < 6; i++)
      {
         string name = "SMC_Btn" + IntegerToString(i);
         ObjectSetInteger(0, name, OBJPROP_STATE, false);
      }
      UpdateDashboard();
   }



   void OnTradeTransaction(const MqlTradeTransaction &trans,
                           const MqlTradeRequest &request,
                           const MqlTradeResult &result)
   {
      if(!InpEnableAILogging || (bool)MQLInfoInteger(MQL_OPTIMIZATION)) return;
      if(trans.type!=TRADE_TRANSACTION_DEAL_ADD || trans.symbol!=m_symbol) return;
      ulong dealTicket=trans.deal;
      if(dealTicket==0 || !HistoryDealSelect(dealTicket)) return;
      long dealEntry=HistoryDealGetInteger(dealTicket,DEAL_ENTRY);
      long positionId=(long)HistoryDealGetInteger(dealTicket,DEAL_POSITION_ID);
      if(positionId<=0) return;
      long dealMagic=HistoryDealGetInteger(dealTicket,DEAL_MAGIC);
      ulong orderTicket=(ulong)HistoryDealGetInteger(dealTicket,DEAL_ORDER);
      double dealPrice=HistoryDealGetDouble(dealTicket,DEAL_PRICE);
      datetime dealTime=(datetime)HistoryDealGetInteger(dealTicket,DEAL_TIME);



      // Opening transaction: match it to the pending setup by order ticket.
      if((dealEntry==DEAL_ENTRY_IN || dealEntry==DEAL_ENTRY_INOUT) && dealMagic==(long)InpMagic &&
         !IdInArray(positionId,m_loggedEntryIds))
      {
         bool pendingMatch=m_hasPendingEntrySetup &&
                           (m_pendingEntryOrderTicket==0 || orderTicket==m_pendingEntryOrderTicket);
         if(pendingMatch)
         {
            if(LogOpenedPositionForId(m_pendingEntrySetup,positionId,dealTicket,orderTicket,dealTime,dealPrice,false))
            {
               m_hasPendingEntrySetup=false; m_pendingEntryOrderTicket=0;
               m_deferredOpeningPositionId=0; m_deferredOpeningDealTicket=0; m_deferredOpeningOrderTicket=0;
            }
         }
         else
         {
            // The transaction can arrive before the synchronous trade call returns. Defer it;
            // after the entry function returns, the original setup is attached and retried.
            m_deferredOpeningPositionId=positionId;
            m_deferredOpeningDealTicket=dealTicket;
            m_deferredOpeningOrderTicket=orderTicket;
            m_deferredOpeningDealPrice=dealPrice;
            m_deferredOpeningDealTime=dealTime;
         }
      }
      if(dealEntry==DEAL_ENTRY_IN) return;
      if(dealEntry!=DEAL_ENTRY_OUT && dealEntry!=DEAL_ENTRY_OUT_BY && dealEntry!=DEAL_ENTRY_INOUT) return;
      if(IsManagedPositionOpenById(positionId)) return; // wait for the final close of a multi-deal lifecycle
      if(IdInArray(positionId,m_loggedResultIds)) return;



      if(!HistorySelectByPosition((ulong)positionId))
      {
         Print("AI logger WARNING: could not select history for position_id=",positionId);
         return;
      }
      double netPnl=0.0;
      int matchingDeals=0;
      bool hasOurOpeningDeal=false;
      datetime positionOpenTimeServer=0;
      ulong openingDealTicket=0, openingOrderTicket=0;
      double openingPrice=0.0;
      ENUM_SIGNAL openingSignal=SIGNAL_NONE;
      datetime latestExitTime=0;
      double latestExitPrice=0.0;
      ulong latestExitDeal=0;
      string exitReason="";
      for(int i=0;i<HistoryDealsTotal();i++)
      {
         ulong t=HistoryDealGetTicket(i);
         if(t==0 || HistoryDealGetInteger(t,DEAL_POSITION_ID)!=positionId) continue;
         if(HistoryDealGetString(t,DEAL_SYMBOL)!=m_symbol) continue;
         netPnl += HistoryDealGetDouble(t,DEAL_PROFIT)+HistoryDealGetDouble(t,DEAL_SWAP)+
                   HistoryDealGetDouble(t,DEAL_COMMISSION)+HistoryDealGetDouble(t,DEAL_FEE);
         long thisEntry=HistoryDealGetInteger(t,DEAL_ENTRY);
         long thisMagic=HistoryDealGetInteger(t,DEAL_MAGIC);
         datetime dt=(datetime)HistoryDealGetInteger(t,DEAL_TIME);
         if(thisMagic==(long)InpMagic && (thisEntry==DEAL_ENTRY_IN || thisEntry==DEAL_ENTRY_INOUT))
         {
            hasOurOpeningDeal=true;
            if(positionOpenTimeServer==0 || dt<positionOpenTimeServer)
            {
               positionOpenTimeServer=dt; openingDealTicket=t;
               openingOrderTicket=(ulong)HistoryDealGetInteger(t,DEAL_ORDER);
               openingPrice=HistoryDealGetDouble(t,DEAL_PRICE);
               long dType=HistoryDealGetInteger(t,DEAL_TYPE);
               openingSignal=(dType==DEAL_TYPE_BUY ? SIGNAL_BUY : (dType==DEAL_TYPE_SELL ? SIGNAL_SELL : SIGNAL_NONE));
            }
         }
         if(thisEntry==DEAL_ENTRY_OUT || thisEntry==DEAL_ENTRY_OUT_BY || thisEntry==DEAL_ENTRY_INOUT)
         {
            if(dt>=latestExitTime)
            {
               latestExitTime=dt; latestExitPrice=HistoryDealGetDouble(t,DEAL_PRICE); latestExitDeal=t;
               exitReason=DealReasonText((ENUM_DEAL_REASON)HistoryDealGetInteger(t,DEAL_REASON),positionId);
            }
         }
         matchingDeals++;
      }
      if(matchingDeals<=0 || !hasOurOpeningDeal) return;



      // Never append an orphan RESULT: create a recovered ENTRY with explicitly unavailable features first.
      if(!IdInArray(positionId,m_loggedEntryIds))
      {
         if(openingSignal==SIGNAL_NONE)
         {
            Print("AI logger ERROR: refusing to fabricate direction for recovered position_id=",positionId,"; wait for a valid opening deal.");
            return;
         }
         LogRecoveredEntry(positionId,openingSignal,openingPrice,0.0,0.0,
                           positionOpenTimeServer,openingDealTicket,openingOrderTicket);
         if(!IdInArray(positionId,m_loggedEntryIds))
         {
            Print("AI logger ERROR: refusing RESULT without a persisted matching ENTRY for position_id=",positionId);
            return;
         }
      }
      if(LogClosedDeal(positionId,netPnl,exitReason,latestExitPrice,latestExitTime,positionOpenTimeServer,latestExitDeal))
      {
         RememberId(positionId,m_loggedResultIds);
         if(GlobalVariableCheck(SMCExitReasonKey(positionId))) GlobalVariableDel(SMCExitReasonKey(positionId));
         if(GlobalVariableCheck(SMCTrailingActiveKey(positionId))) GlobalVariableDel(SMCTrailingActiveKey(positionId));
         if(GlobalVariableCheck(SMCStopModifyAttemptKey(positionId))) GlobalVariableDel(SMCStopModifyAttemptKey(positionId));
         if(GlobalVariableCheck(SMCStopModifyWarningKey(positionId))) GlobalVariableDel(SMCStopModifyWarningKey(positionId));
         m_notify.Send(StringFormat("[SMC Scalper] Position closed on %s. Net P/L: %.2f",m_symbol,netPnl));
      }
   }
};



//+------------------------------------------------------------------+
//| Global EA instance and event handlers                            |
//+------------------------------------------------------------------+
CSMC_EA g_ea;



int OnInit()
{
   if(!g_ea.Init())
   {
      Print("SMC/ICT Scalper initialization failed.");
      return INIT_FAILED;
   }
   return INIT_SUCCEEDED;
}



void OnDeinit(const int reason)
{
   g_ea.Deinit();
}



void OnTick()
{
   g_ea.OnTick();
}



void OnBookEvent(const string &symbol)
{
   g_ea.OnBookEvent(symbol);
}



void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
{
   g_ea.OnChartEvent(id, lparam, dparam, sparam);
}



void OnTradeTransaction(const MqlTradeTransaction &trans,
                        const MqlTradeRequest &request,
                        const MqlTradeResult &result)
{
   g_ea.OnTradeTransaction(trans, request, result);
}
//+------------------------------------------------------------------+
