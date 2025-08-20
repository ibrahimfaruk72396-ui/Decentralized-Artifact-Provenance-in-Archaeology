# Decentralized Artifact Provenance in Archaeology

A blockchain-powered platform that ensures transparent, tamper-proof tracking of archaeological artifacts from discovery to display, fostering trust and accessibility in cultural heritage management.

---

## Overview

The Decentralized Artifact Provenance platform leverages blockchain technology to address the real-world problem of unverifiable artifact provenance in archaeology. By recording every step of an artifact's journey—discovery, excavation, analysis, storage, and exhibition—on-chain, the platform ensures authenticity, prevents illicit trade, and promotes ethical stewardship of cultural heritage. The system uses 4 main smart contracts built with Clarity to create a secure, decentralized ecosystem.

1. **Artifact Registry Contract** – Registers and tracks artifacts with unique IDs and metadata.
2. **Provenance Log Contract** – Maintains an immutable history of artifact ownership and handling.
3. **Access Control Contract** – Manages permissions for archaeologists, museums, and other stakeholders.
4. **Verification Oracle Contract** – Integrates off-chain data (e.g., carbon dating results) for validation.

---

## Features

- **Unique Artifact IDs** with metadata (e.g., origin, material, discovery date)  
- **Immutable Provenance Logs** for transparent artifact history  
- **Role-Based Access** for secure stakeholder interactions  
- **Off-Chain Data Integration** via oracles for scientific verification  
- **Public Transparency** for museum visitors and researchers to verify authenticity  
- **Anti-Fraud Mechanisms** to deter illicit artifact trading  

---

## Smart Contracts

### Artifact Registry Contract
- Registers new artifacts with unique IDs and metadata (e.g., site, date, description)
- Updates artifact status (e.g., excavated, stored, displayed)
- Restricts modifications to authorized parties

### Provenance Log Contract
- Logs all artifact transfers and handling events (e.g., excavation, loan, exhibition)
- Ensures immutability of provenance records
- Provides public query functions for transparency

### Access Control Contract
- Assigns roles (e.g., archaeologist, museum curator, researcher) with specific permissions
- Manages access to sensitive artifact data
- Revokes permissions for unauthorized entities

### Verification Oracle Contract
- Integrates off-chain scientific data (e.g., carbon dating, material analysis)
- Validates data inputs for authenticity
- Triggers updates to artifact metadata

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started)
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/artifact-provenance.git
   ```
3. Run tests:
   ```bash
   npm test
   ```
4. Deploy contracts:
   ```bash
   clarinet deploy
   ```

---

## Usage

Each smart contract is designed to operate independently while integrating seamlessly to provide a complete provenance tracking system. Stakeholders (e.g., archaeologists, museums) interact with the contracts via authorized accounts. Public users can query provenance logs for transparency. Refer to individual contract documentation for detailed function calls and parameters.

---

## License

MIT License
