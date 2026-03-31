interface OkxOrder {
  price: string;
  availableAmount: string;
}

interface OkxBooksResponse {
  data: { buy: OkxOrder[] };
}

export async function fetchUsdtVndRate(): Promise<number> {
  const url = `https://www.okx.com/v3/c2c/tradingOrders/books?quoteCurrency=VND&baseCurrency=USDT&paymentMethod=all&showTrade=false&isAbleFilter=false&showFollow=false&showAlreadyTraded=true&side=buy&userType=all&sortType=price_desc&t=${Date.now()}`;

  const res = await $fetch<OkxBooksResponse>(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });

  const eligible = res.data.buy.filter(
    (o) => parseFloat(o.availableAmount) >= 10000,
  );

  if (eligible.length < 4) throw new Error("Not enough eligible OKX orders");

  const avg =
    (parseFloat(eligible[1].price) +
      parseFloat(eligible[2].price) +
      parseFloat(eligible[3].price)) /
    3;

  return Math.round(avg);
}
