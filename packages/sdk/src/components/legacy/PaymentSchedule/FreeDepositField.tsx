import { TextField } from '@clubmed/trident-ui/ui/forms/TextField';
import { useEffect } from 'react';
import { type ControllerRenderProps, type FieldError } from 'react-hook-form';

import { usePaymentSchedule } from '../../../hooks/data/usePaymentSchedule';
import { useCapsConfigContext } from '../../../hooks/utils/useCapsConfigContext';
import { useFormContext, useWatch } from '../../../hooks/utils/useForm';
import { CapsFormSchema } from '../../../schemas/capsFormSchema';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';

type FreeDepositFieldProps = {
  field: ControllerRenderProps<CapsFormSchema, 'amount'>;
  error?: FieldError;
  isValid?: boolean;
};

export const FreeDepositField = ({ field, error, isValid }: FreeDepositFieldProps) => {
  const { setValue } = useFormContext();
  const { paymentSchedule } = usePaymentSchedule();
  const { content, locale } = useCapsConfigContext();

  const amount = paymentSchedule[0]?.amount;
  const currency = useWatch('currency');
  const donationAmount = useWatch('donation_amount');
  const deadline = paymentSchedule[0]?.deadline;

  const formattedAmount = formatCurrency({
    amount: Number(amount) + Number(donationAmount || 0),
    currency,
    locale,
  });

  useEffect(() => {
    setValue('amount', '', { shouldValidate: false });
  }, [setValue]);

  const validationStatus = isValid ? 'success' : error ? 'error' : 'default';

  return (
    <div className="flex flex-col gap-24">
      <div className="flex justify-between items-center">
        <div>
          <span>
            <span className="text-b3 font-bold">{content.freeDeposit.totalRemaining}</span>
            {deadline && (
              <span className="text-sienna">
                {' '}
                {content.freeDeposit.before} {formatDate(deadline, locale)}
              </span>
            )}
          </span>
        </div>
        <div className="font-bold text-sienna text-b3">{formattedAmount}</div>
      </div>

      <div className="flex flex-col gap-6">
        <TextField
          {...field}
          label={content.freeDeposit.payNowLabel}
          className="!text-b6"
          type="number"
          onChange={(_, value) => field.onChange(value)}
          placeholder={content.freeDeposit.placeholder}
          errorMessage={error?.message}
          validationStatus={validationStatus}
          step="0.01"
        />
      </div>
    </div>
  );
};
