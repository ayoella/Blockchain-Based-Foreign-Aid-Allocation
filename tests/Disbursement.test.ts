import { describe, it, expect, beforeEach } from "vitest";
import { uintCV, principalCV, stringAsciiCV, stringUtf8CV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_AMOUNT = 102;
const ERR_INVALID_RECIPIENT = 103;
const ERR_INVALID_MILESTONE = 104;
const ERR_MILESTONE_NOT_VERIFIED = 105;
const ERR_ALREADY_RELEASED = 106;
const ERR_DISBURSEMENT_NOT_FOUND = 112;
const ERR_INVALID_VERIFIER = 111;
const ERR_MAX_DISBURSEMENTS_EXCEEDED = 114;
const ERR_INVALID_PERCENTAGE = 115;
const ERR_INVALID_CURRENCY = 116;
const ERR_INVALID_GRACE_PERIOD = 117;
const ERR_INVALID_INTEREST_RATE = 118;
const ERR_INVALID_LOCATION = 119;
const ERR_INVALID_DESCRIPTION = 120;

interface Disbursement {
  proposalId: number;
  amount: number;
  recipient: string;
  milestoneId: number;
  verified: boolean;
  released: boolean;
  timestamp: number;
  verifier: string;
  status: string;
  description: string;
  location: string;
  percentage: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class DisbursementMock {
  state: {
    admin: string;
    authorityContract: string | null;
    maxDisbursements: number;
    disbursementCounter: number;
    totalDisbursed: number;
    gracePeriod: number;
    interestRate: number;
    currency: string;
    disbursements: Map<number, Disbursement>;
    disbursementByProposal: Map<number, number>;
    verifiers: Map<string, boolean>;
  } = {
    admin: "ST1ADMIN",
    authorityContract: null,
    maxDisbursements: 500,
    disbursementCounter: 0,
    totalDisbursed: 0,
    gracePeriod: 7,
    interestRate: 5,
    currency: "STX",
    disbursements: new Map(),
    disbursementByProposal: new Map(),
    verifiers: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      admin: "ST1ADMIN",
      authorityContract: null,
      maxDisbursements: 500,
      disbursementCounter: 0,
      totalDisbursed: 0,
      gracePeriod: 7,
      interestRate: 5,
      currency: "STX",
      disbursements: new Map(),
      disbursementByProposal: new Map(),
      verifiers: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  isVerifier(who: string): boolean {
    return this.state.verifiers.get(who) || false;
  }

  setAuthorityContract(contract: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.authorityContract = contract;
    return { ok: true, value: true };
  }

  addVerifier(who: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.verifiers.set(who, true);
    return { ok: true, value: true };
  }

  setGracePeriod(newPeriod: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newPeriod > 30) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    this.state.gracePeriod = newPeriod;
    return { ok: true, value: true };
  }

  setInterestRate(newRate: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newRate > 20) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    this.state.interestRate = newRate;
    return { ok: true, value: true };
  }

  setCurrency(newCur: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!["STX", "USD"].includes(newCur)) return { ok: false, value: ERR_INVALID_CURRENCY };
    this.state.currency = newCur;
    return { ok: true, value: true };
  }

  requestDisbursement(
    proposalId: number,
    amount: number,
    recipient: string,
    milestoneId: number,
    description: string,
    location: string,
    percentage: number
  ): Result<number> {
    if (!this.isVerifier(this.caller) && this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (amount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    if (recipient === this.caller) return { ok: false, value: ERR_INVALID_RECIPIENT };
    if (milestoneId <= 0) return { ok: false, value: ERR_INVALID_MILESTONE };
    if (description.length === 0) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (location.length === 0) return { ok: false, value: ERR_INVALID_LOCATION };
    if (percentage <= 0 || percentage > 100) return { ok: false, value: ERR_INVALID_PERCENTAGE };
    if (this.state.disbursementCounter >= this.state.maxDisbursements) return { ok: false, value: ERR_MAX_DISBURSEMENTS_EXCEEDED };

    const id = this.state.disbursementCounter;
    const disbursement: Disbursement = {
      proposalId,
      amount,
      recipient,
      milestoneId,
      verified: false,
      released: false,
      timestamp: this.blockHeight,
      verifier: this.caller,
      status: "pending",
      description,
      location,
      percentage,
    };
    this.state.disbursements.set(id, disbursement);
    this.state.disbursementByProposal.set(proposalId, id);
    this.state.disbursementCounter++;
    return { ok: true, value: id };
  }

  verifyMilestone(id: number, milestoneId: number): Result<boolean> {
    if (!this.isVerifier(this.caller)) return { ok: false, value: ERR_INVALID_VERIFIER };
    const disb = this.state.disbursements.get(id);
    if (!disb) return { ok: false, value: ERR_DISBURSEMENT_NOT_FOUND };
    if (disb.milestoneId !== milestoneId) return { ok: false, value: ERR_INVALID_MILESTONE };
    if (disb.verified) return { ok: false, value: ERR_MILESTONE_NOT_VERIFIED };
    this.state.disbursements.set(id, { ...disb, verified: true, status: "verified", timestamp: this.blockHeight });
    return { ok: true, value: true };
  }

  releaseFunds(id: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const disb = this.state.disbursements.get(id);
    if (!disb) return { ok: false, value: ERR_DISBURSEMENT_NOT_FOUND };
    if (!disb.verified) return { ok: false, value: ERR_MILESTONE_NOT_VERIFIED };
    if (disb.released) return { ok: false, value: ERR_ALREADY_RELEASED };
    this.state.disbursements.set(id, { ...disb, released: true, status: "released", timestamp: this.blockHeight });
    this.state.totalDisbursed += disb.amount;
    this.stxTransfers.push({ amount: disb.amount, from: this.caller, to: disb.recipient });
    return { ok: true, value: true };
  }

  cancelDisbursement(id: number): Result<boolean> {
    const disb = this.state.disbursements.get(id);
    if (!disb) return { ok: false, value: ERR_DISBURSEMENT_NOT_FOUND };
    if (this.caller !== disb.verifier) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (disb.released) return { ok: false, value: ERR_ALREADY_RELEASED };
    this.state.disbursements.set(id, { ...disb, status: "cancelled", timestamp: this.blockHeight });
    return { ok: true, value: true };
  }

  getDisbursement(id: number): Disbursement | null {
    return this.state.disbursements.get(id) || null;
  }

  getDisbursementByProposal(proposalId: number): number | null {
    return this.state.disbursementByProposal.get(proposalId) || null;
  }

  getDisbursementCount(): Result<number> {
    return { ok: true, value: this.state.disbursementCounter };
  }

  getDisbursementStatus(id: number): Result<string> {
    const disb = this.state.disbursements.get(id);
    if (!disb) return { ok: false, value: ERR_DISBURSEMENT_NOT_FOUND };
    return { ok: true, value: disb.status };
  }
}

describe("Disbursement Contract", () => {
  let contract: DisbursementMock;

  beforeEach(() => {
    contract = new DisbursementMock();
    contract.reset();
  });

  it("rejects unauthorized disbursement request", () => {
    contract.caller = "ST2FAKE";
    const result = contract.requestDisbursement(1, 1000, "ST2RECIPIENT", 1, "Water project", "VillageX", 50);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("rejects milestone verification by non-verifier", () => {
    contract.addVerifier("ST1TEST");
    contract.requestDisbursement(1, 1000, "ST2RECIPIENT", 1, "Water project", "VillageX", 50);
    contract.caller = "ST3FAKE";
    const result = contract.verifyMilestone(0, 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_VERIFIER);
  });

  it("sets grace period successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setGracePeriod(10);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.gracePeriod).toBe(10);
  });

  it("rejects invalid grace period", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setGracePeriod(31);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_GRACE_PERIOD);
  });

});