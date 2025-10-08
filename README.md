# 🌍 Blockchain-Based Foreign Aid Allocation

Welcome to a transparent and secure system for managing foreign aid allocation using the Stacks blockchain and Clarity smart contracts. This project ensures that aid funds are tracked, disbursed, and verified in a decentralized manner, addressing issues like mismanagement and lack of transparency.

## ✨ Features

- 💸 **Transparent Fund Allocation**: Track every unit of aid from donor to recipient.
- 🔒 **Secure Disbursement**: Only authorized entities can disburse or receive funds.
- 📊 **Immutable Audit Trail**: All transactions are recorded on the blockchain.
- 🛡️ **Fraud Prevention**: Prevents duplicate claims or unauthorized access.
- 🌐 **Global Accessibility**: Donors and recipients can verify fund usage in real-time.
- 🏦 **Conditional Release**: Funds are released based on milestones or conditions.
- 📝 **Beneficiary Verification**: Ensures aid reaches verified recipients.

## 🛠 How It Works

### For Donors
- Register as a donor and deposit funds into the system.
- Specify allocation conditions (e.g., project milestones, recipient verification).
- Track fund usage via the blockchain.

### For Aid Organizations
- Register as an authorized organization.
- Submit project proposals with milestones.
- Request fund disbursements upon milestone completion.
- Provide proof of aid delivery (e.g., hashes of delivery receipts).

### For Beneficiaries
- Register and verify identity to receive aid.
- Claim allocated funds or resources.
- Provide confirmation of receipt.

### For Auditors
- Access immutable records to verify fund allocation and usage.
- Confirm compliance with donor conditions.

## 📜 Smart Contracts

1. **DonorRegistry**: Manages donor registration and profiles.
2. **FundPool**: Handles fund deposits and tracks total contributions.
3. **AidProposal**: Manages project proposals submitted by organizations.
4. **Disbursement**: Controls conditional fund releases based on milestones.
5. **BeneficiaryRegistry**: Verifies and manages beneficiary identities.
6. **AuditLog**: Records all transactions for transparency.

## 🚀 Getting Started

1. **Deploy Contracts**: Deploy the Clarity smart contracts on the Stacks blockchain.
2. **Register Entities**: Donors and organizations register via `DonorRegistry` and `BeneficiaryRegistry`.
3. **Deposit Funds**: Donors deposit funds into `FundPool`.
4. **Submit Proposals**: Organizations submit proposals via `AidProposal`.
5. **Disburse Funds**: Funds are released through `Disbursement` upon milestone verification.
6. **Audit**: Use `AuditLog` to verify all transactions.

## 🛠 Example Workflow

1. A donor registers and deposits 100 STX into `FundPool`.
2. An aid organization submits a proposal for a clean water project via `AidProposal`.
3. Upon milestone completion (e.g., well construction), the organization requests funds.
4. `Disbursement` verifies conditions and releases funds to the organization.
5. Beneficiaries confirm receipt via `BeneficiaryRegistry`.
6. Auditors verify the process using `AuditLog`.

## 🔧 Requirements

- Stacks blockchain environment
- Clarity SDK for contract development
- Wallet with STX for transaction fees

## 📝 Future Enhancements

- Multi-signature approval for disbursements
- Integration with off-chain oracles for real-world milestone verification
- Public dashboard for real-time aid tracking
