// 1. Define a plain JavaScript object and freeze it with 'as const'
export const ConsentStatus = {
  Granted: 1,
  Revoked: 0,
} as const; // 'as const' makes all properties readonly literal types

// 2. Extract the type of the values (1 | 2 | 3)
export type ConsentStatus = (typeof ConsentStatus)[keyof typeof ConsentStatus];

type ConsentStatusKey = keyof typeof ConsentStatus;

const ConsentStatusInversed: Record<ConsentStatus, ConsentStatusKey> =
  Object.keys(ConsentStatus)
    .map((key) => [key, ConsentStatus[key]])
    .reduce(
      (acc, [key, val]) => {
        acc[val] = key;
        return acc;
      },
      {} as Record<ConsentStatus, ConsentStatusKey>,
    );
export function format(status: ConsentStatus): string {
  return ConsentStatusInversed[status];
}
