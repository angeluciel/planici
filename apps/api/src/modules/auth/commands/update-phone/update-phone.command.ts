export class UpdatePhoneCommand {
  constructor(
    readonly userId: string,
    /** E.164, or null to remove the phone */
    readonly phone: string | null,
  ) {}
}
