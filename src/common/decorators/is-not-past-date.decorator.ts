import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isNotPastDate', async: false })
export class IsNotPastDateConstraint implements ValidatorConstraintInterface {
  validate(value: string): boolean {
    if (!value || typeof value !== 'string') return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const inputDate = new Date(`${value}T00:00:00`);
    if (isNaN(inputDate.getTime())) return false;

    return inputDate.getTime() >= today.getTime();
  }

  defaultMessage(): string {
    return 'Date cannot be in the past';
  }
}

export function IsNotPastDate(validationOptions?: ValidationOptions) {
  return function (object: any, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsNotPastDateConstraint,
    });
  };
}
