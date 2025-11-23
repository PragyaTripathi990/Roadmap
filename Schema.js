/**
 * BSE StAR MF API - Complete MongoDB Schema
 * Database: wealth_management_db
 * Version: 1.0
 * Date: November 23, 2025
 */

// ============================================================================
// 1. USERS & AUTHENTICATION
// ============================================================================

db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "phone", "pan", "created_at"],
      properties: {
        _id: { bsonType: "objectId" },
        email: { bsonType: "string", pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" },
        phone: { bsonType: "string", pattern: "^[0-9]{10}$" },
        pan: { bsonType: "string", pattern: "^[A-Z]{5}[0-9]{4}[A-Z]{1}$" },
        name: { bsonType: "string" },
        date_of_birth: { bsonType: "date" },
        gender: { enum: ["M", "F", "O"] },
        address: {
          bsonType: "object",
          properties: {
            line1: { bsonType: "string" },
            line2: { bsonType: "string" },
            city: { bsonType: "string" },
            state: { bsonType: "string" },
            pincode: { bsonType: "string", pattern: "^[0-9]{6}$" },
            country: { bsonType: "string", default: "India" }
          }
        },
        is_nri: { bsonType: "bool", default: false },
        is_minor: { bsonType: "bool", default: false },
        guardian_pan: { bsonType: "string" }, // For minors
        nominee: {
          bsonType: "object",
          properties: {
            name: { bsonType: "string" },
            relationship: { bsonType: "string" },
            dob: { bsonType: "date" },
            percentage: { bsonType: "int", minimum: 0, maximum: 100 }
          }
        },
        status: { enum: ["active", "inactive", "blocked", "deleted"], default: "active" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

// Indexes for users
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ phone: 1 }, { unique: true });
db.users.createIndex({ pan: 1 }, { unique: true });
db.users.createIndex({ created_at: -1 });

// ============================================================================
// 2. KYC, CKYC & FATCA
// ============================================================================

db.createCollection("kyc_documents", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "document_type", "status"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        document_type: { 
          enum: ["pan_card", "aadhaar_card", "passport", "driving_license", "voter_id", 
                 "bank_statement", "utility_bill", "photo", "signature"] 
        },
        document_number: { bsonType: "string" },
        document_url: { bsonType: "string" }, // S3/Cloud storage URL
        verification_status: { 
          enum: ["pending", "verified", "rejected", "expired"], 
          default: "pending" 
        },
        verified_by: { bsonType: "string" },
        verified_at: { bsonType: "date" },
        rejection_reason: { bsonType: "string" },
        expiry_date: { bsonType: "date" },
        uploaded_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.kyc_documents.createIndex({ user_id: 1, document_type: 1 });
db.kyc_documents.createIndex({ verification_status: 1 });

// CKYC (Central KYC) Records
db.createCollection("ckyc_records", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "ckyc_number"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        ckyc_number: { bsonType: "string" }, // 14-digit CKYC number
        ckyc_status: { enum: ["verified", "pending", "not_found", "failed"] },
        download_date: { bsonType: "date" },
        ckyc_data: { bsonType: "object" }, // Complete CKYC XML data
        upload_to_bse_status: { enum: ["pending", "uploaded", "failed"] },
        bse_response: { bsonType: "string" },
        uploaded_at: { bsonType: "date" },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.ckyc_records.createIndex({ user_id: 1 }, { unique: true });
db.ckyc_records.createIndex({ ckyc_number: 1 }, { unique: true });

// FATCA (Foreign Account Tax Compliance Act) Records
db.createCollection("fatca_records", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "tax_residency"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        tax_residency: { enum: ["resident_indian", "non_resident_indian", "foreign_national"] },
        birth_country: { bsonType: "string" },
        birth_city: { bsonType: "string" },
        nationality: { bsonType: "string" },
        tax_identification_number: { bsonType: "string" },
        occupation: { bsonType: "string" },
        income_source: { enum: ["salary", "business", "profession", "agriculture", "other"] },
        gross_annual_income: { bsonType: "string" },
        politically_exposed_person: { bsonType: "bool", default: false },
        upload_status: { enum: ["pending", "uploaded", "failed"] },
        bse_response: { bsonType: "string" },
        uploaded_at: { bsonType: "date" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.fatca_records.createIndex({ user_id: 1 }, { unique: true });

// ============================================================================
// 3. UCC (Unique Client Code) OPERATIONS
// ============================================================================

db.createCollection("ucc_mappings", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "member_id"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        member_id: { bsonType: "string" }, // BSE Member ID
        ucc_code: { bsonType: "string" }, // Unique Client Code from BSE
        client_code: { bsonType: "string" },
        holding_nature: { enum: ["SI", "AS", "JO"], default: "SI" }, // Single, Anyone or Survivor, Joint
        tax_status: { 
          enum: ["01", "02", "03", "04", "05", "06", "07", "08", "24", "26"],
          // 01=Individual, 02=HUF, 03=Company, 04=Firm, 05=Trust, 06=AOP, 07=BOI, 08=Local Authority
        },
        occupation_code: { bsonType: "string" },
        bank_accounts: {
          bsonType: "array",
          items: {
            bsonType: "object",
            properties: {
              bank_name: { bsonType: "string" },
              bank_branch: { bsonType: "string" },
              account_number: { bsonType: "string" },
              ifsc_code: { bsonType: "string", pattern: "^[A-Z]{4}0[A-Z0-9]{6}$" },
              account_type: { enum: ["SB", "CA", "NRE", "NRO"], default: "SB" },
              is_primary: { bsonType: "bool", default: false },
              is_verified: { bsonType: "bool", default: false },
              penny_drop_status: { enum: ["pending", "success", "failed"] }
            }
          }
        },
        ucc_creation_status: { 
          enum: ["initiated", "pending", "created", "failed", "rejected"], 
          default: "initiated" 
        },
        bse_response: { bsonType: "string" },
        error_message: { bsonType: "string" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.ucc_mappings.createIndex({ user_id: 1 }, { unique: true });
db.ucc_mappings.createIndex({ ucc_code: 1 }, { unique: true, sparse: true });
db.ucc_mappings.createIndex({ member_id: 1, client_code: 1 });

// ============================================================================
// 4. MUTUAL FUND SCHEMES
// ============================================================================

db.createCollection("schemes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["scheme_code", "scheme_name", "amc_code"],
      properties: {
        _id: { bsonType: "objectId" },
        scheme_code: { bsonType: "string" }, // BSE Scheme Code
        unique_no: { bsonType: "string" }, // RTA Unique Number
        scheme_name: { bsonType: "string" },
        scheme_type: { enum: ["Open", "Close", "Interval"] },
        scheme_plan: { enum: ["Growth", "Dividend", "Bonus", "IDCW"] },
        amc_code: { bsonType: "string" }, // Asset Management Company Code
        amc_name: { bsonType: "string" },
        registrar: { bsonType: "string" }, // RTA (CAMS, Karvy, etc.)
        category: { 
          enum: ["Equity", "Debt", "Hybrid", "Money Market", "Commodity", "Solution Oriented", "Other"] 
        },
        sub_category: { bsonType: "string" },
        risk_level: { enum: ["Low", "Moderately Low", "Moderate", "Moderately High", "High", "Very High"] },
        minimum_purchase_amount: { bsonType: "decimal" },
        purchase_amount_multiplier: { bsonType: "decimal" },
        minimum_sip_amount: { bsonType: "decimal" },
        sip_frequency: { bsonType: "array", items: { bsonType: "string" } }, // ["Daily", "Weekly", "Monthly", "Quarterly"]
        minimum_redemption_qty: { bsonType: "decimal" },
        exit_load: { bsonType: "string" },
        lock_in_period: { bsonType: "int" }, // In days
        nav: { bsonType: "decimal" },
        nav_date: { bsonType: "date" },
        is_active: { bsonType: "bool", default: true },
        is_purchase_allowed: { bsonType: "bool", default: true },
        is_redemption_allowed: { bsonType: "bool", default: true },
        is_switch_allowed: { bsonType: "bool", default: true },
        is_sip_allowed: { bsonType: "bool", default: true },
        is_stp_allowed: { bsonType: "bool", default: true },
        is_swp_allowed: { bsonType: "bool", default: true },
        settlement_type: { enum: ["L0", "L1", "L2", "L3"] }, // Settlement period
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" },
        synced_at: { bsonType: "date" }
      }
    }
  }
});

db.schemes.createIndex({ scheme_code: 1 }, { unique: true });
db.schemes.createIndex({ amc_code: 1 });
db.schemes.createIndex({ category: 1, sub_category: 1 });
db.schemes.createIndex({ is_active: 1, is_purchase_allowed: 1 });
db.schemes.createIndex({ scheme_name: "text" });

// NAV History
db.createCollection("nav_history", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["scheme_code", "nav", "nav_date"],
      properties: {
        _id: { bsonType: "objectId" },
        scheme_code: { bsonType: "string" },
        nav: { bsonType: "decimal" },
        nav_date: { bsonType: "date" },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.nav_history.createIndex({ scheme_code: 1, nav_date: -1 });
db.nav_history.createIndex({ nav_date: -1 });

// ============================================================================
// 5. ORDERS (Purchase, Redemption, SIP, XSIP, Switch, Spread, STP, SWP)
// ============================================================================

db.createCollection("orders", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "order_type", "amount_or_units", "status"],
      properties: {
        _id: { bsonType: "objectId" },
        order_id: { bsonType: "string" }, // Internal order ID
        user_id: { bsonType: "objectId" },
        ucc_code: { bsonType: "string" },
        
        // Order Type
        order_type: { 
          enum: ["PURCHASE", "REDEMPTION", "SIP", "XSIP", "SWITCH", "SPREAD", "STP", "SWP"] 
        },
        trans_code: { 
          enum: ["NEW", "CAN", "MOD"], 
          default: "NEW" 
        }, // NEW=New Order, CAN=Cancel, MOD=Modify
        
        // Scheme Details
        scheme_code: { bsonType: "string" },
        scheme_name: { bsonType: "string" },
        
        // For Switch Orders
        target_scheme_code: { bsonType: "string" }, // For switch/STP
        target_scheme_name: { bsonType: "string" },
        
        // Amount/Units
        buy_sell: { enum: ["P", "R", "D"], default: "P" }, // P=Purchase, R=Redemption, D=Dividend
        buy_sell_type: { 
          enum: ["FRESH", "ADDITIONAL"], 
          default: "FRESH" 
        },
        amount_or_units: { bsonType: "string" }, // "AMOUNT" or "UNITS"
        amount: { bsonType: "decimal" },
        quantity: { bsonType: "decimal" }, // Units
        all_redeem: { enum: ["Y", "N"], default: "N" }, // Redeem all units
        
        // Folio Details
        folio_number: { bsonType: "string" },
        dp_txn: { enum: ["P", "D"], default: "P" }, // P=Physical, D=Demat
        
        // SIP/XSIP Specific
        sip_frequency: { enum: ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY"] },
        sip_installments: { bsonType: "int" },
        sip_start_date: { bsonType: "date" },
        sip_end_date: { bsonType: "date" },
        perpetual_flag: { enum: ["Y", "N"], default: "N" },
        sip_period_day: { bsonType: "string" }, // 01-28 for monthly
        mandate_id: { bsonType: "string" },
        
        // STP/SWP Specific
        stp_swp_frequency: { enum: ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY"] },
        stp_swp_date: { bsonType: "string" },
        stp_swp_amount: { bsonType: "decimal" },
        
        // Payment Details
        payment_mode: { 
          enum: ["NETBANKING", "UPI", "DEBIT_CARD", "MANDATE", "CHEQUE", "RTGS", "NEFT"] 
        },
        payment_id: { bsonType: "string" },
        payment_status: { 
          enum: ["pending", "initiated", "success", "failed", "refund_initiated", "refunded"],
          default: "pending"
        },
        
        // KYC & Compliance
        kyc_status: { enum: ["Y", "N"], default: "Y" },
        euin: { bsonType: "string" }, // Employee Unique Identification Number
        euin_val: { enum: ["Y", "N"], default: "N" },
        euin_declaration: { enum: ["Y", "N"], default: "N" },
        
        // Order Status
        status: { 
          enum: ["initiated", "payment_pending", "payment_success", "payment_failed", 
                 "submitted", "pending_at_bse", "executed", "allotted", "rejected", 
                 "cancelled", "failed"],
          default: "initiated"
        },
        
        // BSE Response
        bse_order_number: { bsonType: "string" }, // Order number from BSE
        bse_trans_no: { bsonType: "string" },
        bse_session_id: { bsonType: "string" },
        bse_status: { bsonType: "string" },
        bse_remarks: { bsonType: "string" },
        bse_response_code: { bsonType: "string" },
        
        // Execution Details
        units_allotted: { bsonType: "decimal" },
        nav_applied: { bsonType: "decimal" },
        settlement_type: { bsonType: "string" },
        settlement_number: { bsonType: "string" },
        redemption_amount: { bsonType: "decimal" },
        executed_at: { bsonType: "date" },
        
        // Additional Info
        remarks: { bsonType: "string" },
        sub_broker_code: { bsonType: "string" },
        sub_broker_arn: { bsonType: "string" },
        ip_address: { bsonType: "string" },
        device_info: { bsonType: "string" },
        
        // Timestamps
        created_at: { bsonType: "date" },
        submitted_at: { bsonType: "date" },
        updated_at: { bsonType: "date" },
        
        // Retry Logic
        retry_count: { bsonType: "int", default: 0 },
        last_retry_at: { bsonType: "date" },
        
        // Audit
        created_by: { bsonType: "string" },
        updated_by: { bsonType: "string" }
      }
    }
  }
});

db.orders.createIndex({ order_id: 1 }, { unique: true });
db.orders.createIndex({ user_id: 1, created_at: -1 });
db.orders.createIndex({ ucc_code: 1, created_at: -1 });
db.orders.createIndex({ bse_order_number: 1 }, { sparse: true });
db.orders.createIndex({ status: 1 });
db.orders.createIndex({ order_type: 1, status: 1 });
db.orders.createIndex({ payment_status: 1 });
db.orders.createIndex({ created_at: -1 });

// Order Rejection History
db.createCollection("order_rejections", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "rejection_reason"],
      properties: {
        _id: { bsonType: "objectId" },
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        bse_order_number: { bsonType: "string" },
        rejection_code: { bsonType: "string" },
        rejection_reason: { bsonType: "string" },
        rejected_at: { bsonType: "date" },
        refund_initiated: { bsonType: "bool", default: false },
        refund_completed_at: { bsonType: "date" }
      }
    }
  }
});

db.order_rejections.createIndex({ order_id: 1 });
db.order_rejections.createIndex({ rejected_at: -1 });

// ============================================================================
// 6. MANDATES (NACH, e-NACH, Aadhaar OTP)
// ============================================================================

db.createCollection("mandates", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "mandate_type", "amount"],
      properties: {
        _id: { bsonType: "objectId" },
        mandate_id: { bsonType: "string" }, // BSE Mandate ID
        user_id: { bsonType: "objectId" },
        ucc_code: { bsonType: "string" },
        
        // Mandate Type
        mandate_type: { 
          enum: ["PHYSICAL_NACH", "E_NACH", "NET_BANKING", "DEBIT_CARD", "AADHAAR_OTP", "E_MANDATE"],
          default: "E_NACH"
        },
        
        // Mandate Details
        amount: { bsonType: "decimal" }, // Maximum debit amount
        start_date: { bsonType: "date" },
        end_date: { bsonType: "date" },
        frequency: { enum: ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "AS_WHEN_PRESENTED"] },
        
        // Bank Details
        bank_name: { bsonType: "string" },
        bank_account_number: { bsonType: "string" },
        ifsc_code: { bsonType: "string" },
        account_type: { enum: ["SB", "CA", "NRE", "NRO"] },
        
        // NACH/UMRN Details
        umrn: { bsonType: "string" }, // Unique Mandate Reference Number
        nach_type: { enum: ["CREATE", "MODIFY", "CANCEL"] },
        
        // e-NACH Specific
        emandate_url: { bsonType: "string" }, // URL for e-mandate registration
        emandate_request_id: { bsonType: "string" },
        
        // Aadhaar OTP Specific
        aadhaar_number: { bsonType: "string" }, // Encrypted
        otp_sent_at: { bsonType: "date" },
        otp_verified_at: { bsonType: "date" },
        
        // Status
        status: { 
          enum: ["pending", "registration_initiated", "otp_sent", "otp_verified", 
                 "active", "expired", "cancelled", "rejected", "failed"],
          default: "pending"
        },
        
        // BSE Response
        bse_response: { bsonType: "string" },
        bse_status_code: { bsonType: "string" },
        bse_mandate_number: { bsonType: "string" },
        
        // Usage Tracking
        usage_count: { bsonType: "int", default: 0 },
        total_debited: { bsonType: "decimal", default: 0 },
        last_used_at: { bsonType: "date" },
        
        // Timestamps
        registered_at: { bsonType: "date" },
        activated_at: { bsonType: "date" },
        cancelled_at: { bsonType: "date" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.mandates.createIndex({ mandate_id: 1 }, { unique: true, sparse: true });
db.mandates.createIndex({ user_id: 1, status: 1 });
db.mandates.createIndex({ umrn: 1 }, { sparse: true });
db.mandates.createIndex({ status: 1, end_date: 1 });

// Mandate Usage Log
db.createCollection("mandate_usage_log", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["mandate_id", "order_id", "amount"],
      properties: {
        _id: { bsonType: "objectId" },
        mandate_id: { bsonType: "string" },
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        amount: { bsonType: "decimal" },
        debit_status: { enum: ["initiated", "success", "failed", "reversed"] },
        debit_date: { bsonType: "date" },
        bank_reference: { bsonType: "string" },
        failure_reason: { bsonType: "string" },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.mandate_usage_log.createIndex({ mandate_id: 1, created_at: -1 });
db.mandate_usage_log.createIndex({ order_id: 1 });

// ============================================================================
// 7. PAYMENTS (Integrated Payment API)
// ============================================================================

db.createCollection("payments", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "amount", "payment_method"],
      properties: {
        _id: { bsonType: "objectId" },
        payment_id: { bsonType: "string" }, // Internal payment ID
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        
        // Payment Details
        amount: { bsonType: "decimal" },
        currency: { bsonType: "string", default: "INR" },
        payment_method: { 
          enum: ["NETBANKING", "UPI", "DEBIT_CARD", "CREDIT_CARD", "MANDATE", "QR_CODE", "CHEQUE", "RTGS", "NEFT"] 
        },
        
        // Payment Gateway Details
        gateway_name: { enum: ["RAZORPAY", "PAYTM", "BILLDESK", "CCAVENUE", "BSE_PG", "ATOM"] },
        gateway_order_id: { bsonType: "string" },
        gateway_payment_id: { bsonType: "string" },
        gateway_signature: { bsonType: "string" },
        
        // UPI Specific
        upi_id: { bsonType: "string" },
        upi_transaction_id: { bsonType: "string" },
        
        // Netbanking Specific
        bank_code: { bsonType: "string" },
        bank_name: { bsonType: "string" },
        bank_transaction_id: { bsonType: "string" },
        
        // Card Specific
        card_network: { enum: ["VISA", "MASTERCARD", "RUPAY", "AMEX"] },
        card_last4: { bsonType: "string" },
        card_token: { bsonType: "string" },
        
        // QR Code
        qr_code_url: { bsonType: "string" },
        qr_code_data: { bsonType: "string" },
        
        // Payment Status
        status: { 
          enum: ["created", "pending", "authorized", "captured", "success", "failed", 
                 "timeout", "refund_initiated", "refunded", "partial_refund"],
          default: "created"
        },
        
        // Reconciliation
        is_reconciled: { bsonType: "bool", default: false },
        reconciled_at: { bsonType: "date" },
        
        // Refund Details
        refund_id: { bsonType: "string" },
        refund_amount: { bsonType: "decimal" },
        refund_reason: { bsonType: "string" },
        refund_status: { enum: ["pending", "processed", "failed"] },
        refunded_at: { bsonType: "date" },
        
        // Retry & Timeout
        retry_count: { bsonType: "int", default: 0 },
        timeout_at: { bsonType: "date" },
        
        // Additional Info
        ip_address: { bsonType: "string" },
        user_agent: { bsonType: "string" },
        callback_url: { bsonType: "string" },
        return_url: { bsonType: "string" },
        
        // Webhooks
        webhook_received_at: { bsonType: "date" },
        webhook_data: { bsonType: "object" },
        
        // Timestamps
        initiated_at: { bsonType: "date" },
        completed_at: { bsonType: "date" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.payments.createIndex({ payment_id: 1 }, { unique: true });
db.payments.createIndex({ order_id: 1 });
db.payments.createIndex({ gateway_payment_id: 1 }, { sparse: true });
db.payments.createIndex({ status: 1 });
db.payments.createIndex({ user_id: 1, created_at: -1 });
db.payments.createIndex({ created_at: -1 });

// Payment Webhooks Log
db.createCollection("payment_webhooks", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["payment_id", "webhook_data"],
      properties: {
        _id: { bsonType: "objectId" },
        payment_id: { bsonType: "string" },
        gateway_name: { bsonType: "string" },
        webhook_data: { bsonType: "object" },
        signature_verified: { bsonType: "bool" },
        processed: { bsonType: "bool", default: false },
        processing_error: { bsonType: "string" },
        received_at: { bsonType: "date" },
        processed_at: { bsonType: "date" }
      }
    }
  }
});

db.payment_webhooks.createIndex({ payment_id: 1, received_at: -1 });

// ============================================================================
// 8. CHEQUE WORKFLOWS
// ============================================================================

db.createCollection("cheque_transactions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "cheque_number", "amount"],
      properties: {
        _id: { bsonType: "objectId" },
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        ucc_code: { bsonType: "string" },
        
        // Cheque Details
        cheque_number: { bsonType: "string" },
        cheque_date: { bsonType: "date" },
        amount: { bsonType: "decimal" },
        bank_name: { bsonType: "string" },
        bank_branch: { bsonType: "string" },
        ifsc_code: { bsonType: "string" },
        micr_code: { bsonType: "string" },
        
        // Cheque Image (for NRI Minor)
        cheque_image_front_url: { bsonType: "string" },
        cheque_image_back_url: { bsonType: "string" },
        upload_status: { enum: ["pending", "uploaded", "failed"] },
        
        // Collection Details
        collection_type: { enum: ["DOORSTEP", "DROP_BOX", "COURIER", "IN_PERSON"] },
        collection_address: { bsonType: "object" },
        collection_scheduled_date: { bsonType: "date" },
        collection_completed_date: { bsonType: "date" },
        collected_by: { bsonType: "string" },
        
        // Challan Details
        challan_number: { bsonType: "string" },
        challan_generated_at: { bsonType: "date" },
        challan_pdf_url: { bsonType: "string" },
        
        // Clearing Status
        status: { 
          enum: ["pending_collection", "collected", "deposited", "clearing", 
                 "cleared", "bounced", "cancelled"],
          default: "pending_collection"
        },
        clearing_date: { bsonType: "date" },
        bounce_reason: { bsonType: "string" },
        
        // BSE Response
        bse_cheque_ref_number: { bsonType: "string" },
        bse_status: { bsonType: "string" },
        
        // Timestamps
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.cheque_transactions.createIndex({ order_id: 1 });
db.cheque_transactions.createIndex({ cheque_number: 1 });
db.cheque_transactions.createIndex({ challan_number: 1 }, { sparse: true });
db.cheque_transactions.createIndex({ status: 1 });
db.cheque_transactions.createIndex({ user_id: 1, created_at: -1 });

// ============================================================================
// 9. HOLDINGS & PORTFOLIO
// ============================================================================

db.createCollection("holdings", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "scheme_code", "folio_number"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        ucc_code: { bsonType: "string" },
        scheme_code: { bsonType: "string" },
        scheme_name: { bsonType: "string" },
        folio_number: { bsonType: "string" },
        
        // Units & Value
        units: { bsonType: "decimal" },
        available_units: { bsonType: "decimal" }, // Excluding locked units
        locked_units: { bsonType: "decimal", default: 0 }, // In STP/SWP
        average_nav: { bsonType: "decimal" },
        current_nav: { bsonType: "decimal" },
        invested_amount: { bsonType: "decimal" },
        current_value: { bsonType: "decimal" },
        
        // Gains/Loss
        total_gain_loss: { bsonType: "decimal" },
        gain_loss_percentage: { bsonType: "decimal" },
        realized_gain_loss: { bsonType: "decimal" },
        unrealized_gain_loss: { bsonType: "decimal" },
        
        // First Purchase
        first_purchase_date: { bsonType: "date" },
        first_purchase_nav: { bsonType: "decimal" },
        
        // XIRR
        xirr: { bsonType: "decimal" },
        
        // Status
        status: { enum: ["active", "fully_redeemed", "blocked"], default: "active" },
        
        // Timestamps
        last_transaction_date: { bsonType: "date" },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.holdings.createIndex({ user_id: 1, scheme_code: 1, folio_number: 1 }, { unique: true });
db.holdings.createIndex({ user_id: 1, status: 1 });
db.holdings.createIndex({ folio_number: 1 });

// Transaction History for Holdings
db.createCollection("transaction_history", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "order_id", "transaction_type"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        order_id: { bsonType: "string" },
        folio_number: { bsonType: "string" },
        scheme_code: { bsonType: "string" },
        scheme_name: { bsonType: "string" },
        
        transaction_type: { 
          enum: ["PURCHASE", "REDEMPTION", "SIP", "SWITCH_IN", "SWITCH_OUT", 
                 "STP_IN", "STP_OUT", "SWP", "DIVIDEND"] 
        },
        
        units: { bsonType: "decimal" },
        nav: { bsonType: "decimal" },
        amount: { bsonType: "decimal" },
        stamp_duty: { bsonType: "decimal" },
        
        transaction_date: { bsonType: "date" },
        settlement_date: { bsonType: "date" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.transaction_history.createIndex({ user_id: 1, transaction_date: -1 });
db.transaction_history.createIndex({ order_id: 1 });
db.transaction_history.createIndex({ folio_number: 1, transaction_date: -1 });

// ============================================================================
// 10. REPORTS & STATEMENTS
// ============================================================================

// Order Status Reports
db.createCollection("order_status_reports", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["report_type", "from_date", "to_date"],
      properties: {
        _id: { bsonType: "objectId" },
        report_id: { bsonType: "string" },
        report_type: { 
          enum: ["ORDER_STATUS", "ALLOTMENT", "REDEMPTION", "STATEMENT", "CONSOLIDATED"] 
        },
        user_id: { bsonType: "objectId" },
        ucc_code: { bsonType: "string" },
        
        from_date: { bsonType: "date" },
        to_date: { bsonType: "date" },
        
        orders_included: { bsonType: "array" },
        total_orders: { bsonType: "int" },
        
        report_data: { bsonType: "object" },
        report_file_url: { bsonType: "string" }, // PDF/Excel URL
        
        status: { enum: ["generating", "completed", "failed"], default: "generating" },
        
        generated_at: { bsonType: "date" },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.order_status_reports.createIndex({ report_id: 1 }, { unique: true });
db.order_status_reports.createIndex({ user_id: 1, created_at: -1 });

// Allotment Reports
db.createCollection("allotment_reports", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "units_allotted"],
      properties: {
        _id: { bsonType: "objectId" },
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        scheme_code: { bsonType: "string" },
        folio_number: { bsonType: "string" },
        
        units_allotted: { bsonType: "decimal" },
        nav: { bsonType: "decimal" },
        amount: { bsonType: "decimal" },
        stamp_duty: { bsonType: "decimal" },
        
        allotment_date: { bsonType: "date" },
        settlement_number: { bsonType: "string" },
        
        bse_response: { bsonType: "string" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.allotment_reports.createIndex({ order_id: 1 }, { unique: true });
db.allotment_reports.createIndex({ user_id: 1, allotment_date: -1 });

// Redemption Statements
db.createCollection("redemption_statements", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "redemption_amount"],
      properties: {
        _id: { bsonType: "objectId" },
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        scheme_code: { bsonType: "string" },
        folio_number: { bsonType: "string" },
        
        units_redeemed: { bsonType: "decimal" },
        nav: { bsonType: "decimal" },
        redemption_amount: { bsonType: "decimal" },
        exit_load: { bsonType: "decimal" },
        net_amount: { bsonType: "decimal" },
        
        bank_account_number: { bsonType: "string" },
        ifsc_code: { bsonType: "string" },
        
        redemption_date: { bsonType: "date" },
        credit_date: { bsonType: "date" },
        utr_number: { bsonType: "string" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.redemption_statements.createIndex({ order_id: 1 }, { unique: true });
db.redemption_statements.createIndex({ user_id: 1, redemption_date: -1 });

// Capital Gains Reports
db.createCollection("capital_gains_reports", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "financial_year"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        financial_year: { bsonType: "string" }, // "2024-25"
        
        short_term_capital_gains: { bsonType: "decimal" },
        long_term_capital_gains: { bsonType: "decimal" },
        total_capital_gains: { bsonType: "decimal" },
        
        transactions: { bsonType: "array" },
        
        report_pdf_url: { bsonType: "string" },
        
        generated_at: { bsonType: "date" },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.capital_gains_reports.createIndex({ user_id: 1, financial_year: 1 }, { unique: true });

// ============================================================================
// 11. SIP ADVANCED FEATURES
// ============================================================================

// SIP Pause Management
db.createCollection("sip_pause_requests", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["sip_order_id", "pause_from", "pause_to"],
      properties: {
        _id: { bsonType: "objectId" },
        sip_order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        
        pause_from: { bsonType: "date" },
        pause_to: { bsonType: "date" },
        reason: { bsonType: "string" },
        
        status: { enum: ["pending", "approved", "active", "completed", "rejected"] },
        
        bse_response: { bsonType: "string" },
        
        created_at: { bsonType: "date" },
        activated_at: { bsonType: "date" },
        completed_at: { bsonType: "date" }
      }
    }
  }
});

db.sip_pause_requests.createIndex({ sip_order_id: 1 });
db.sip_pause_requests.createIndex({ user_id: 1, status: 1 });

// SIP to XSIP Shift
db.createCollection("sip_xsip_shifts", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["old_sip_order_id", "new_xsip_order_id"],
      properties: {
        _id: { bsonType: "objectId" },
        old_sip_order_id: { bsonType: "string" },
        new_xsip_order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        
        shift_reason: { bsonType: "string" },
        
        status: { enum: ["initiated", "old_sip_cancelled", "new_xsip_created", "completed", "failed"] },
        
        bse_response: { bsonType: "string" },
        
        initiated_at: { bsonType: "date" },
        completed_at: { bsonType: "date" }
      }
    }
  }
});

db.sip_xsip_shifts.createIndex({ old_sip_order_id: 1 });
db.sip_xsip_shifts.createIndex({ user_id: 1, initiated_at: -1 });

// ============================================================================
// 12. BSE SESSION MANAGEMENT
// ============================================================================

db.createCollection("bse_sessions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["member_id", "password_token"],
      properties: {
        _id: { bsonType: "objectId" },
        member_id: { bsonType: "string" },
        user_id: { bsonType: "string" }, // BSE User ID
        password: { bsonType: "string" }, // Encrypted
        
        // Session Token from getPassword API
        password_token: { bsonType: "string" }, // Encrypted session ID
        
        token_generated_at: { bsonType: "date" },
        token_expires_at: { bsonType: "date" },
        
        is_active: { bsonType: "bool", default: true },
        
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.bse_sessions.createIndex({ member_id: 1, is_active: 1 });
db.bse_sessions.createIndex({ token_expires_at: 1 });

// ============================================================================
// 13. ERROR LOGS & DEBUGGING
// ============================================================================

db.createCollection("bse_api_logs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["api_endpoint", "request_data"],
      properties: {
        _id: { bsonType: "objectId" },
        api_endpoint: { bsonType: "string" },
        http_method: { enum: ["GET", "POST", "PUT", "DELETE"] },
        
        request_data: { bsonType: "object" },
        request_headers: { bsonType: "object" },
        
        response_data: { bsonType: "object" },
        response_status: { bsonType: "int" },
        response_time_ms: { bsonType: "int" },
        
        order_id: { bsonType: "string" },
        user_id: { bsonType: "objectId" },
        
        is_error: { bsonType: "bool", default: false },
        error_message: { bsonType: "string" },
        error_code: { bsonType: "string" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.bse_api_logs.createIndex({ created_at: -1 });
db.bse_api_logs.createIndex({ is_error: 1, created_at: -1 });
db.bse_api_logs.createIndex({ order_id: 1 });

// Error Code Master
db.createCollection("bse_error_codes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["error_code", "description"],
      properties: {
        _id: { bsonType: "objectId" },
        error_code: { bsonType: "string" },
        description: { bsonType: "string" },
        resolution: { bsonType: "string" },
        severity: { enum: ["low", "medium", "high", "critical"] },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.bse_error_codes.createIndex({ error_code: 1 }, { unique: true });

// ============================================================================
// 14. BANK CODES MASTER DATA
// ============================================================================

// UPI Bank Codes
db.createCollection("upi_bank_codes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["bank_code", "bank_name"],
      properties: {
        _id: { bsonType: "objectId" },
        bank_code: { bsonType: "string" },
        bank_name: { bsonType: "string" },
        is_active: { bsonType: "bool", default: true },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.upi_bank_codes.createIndex({ bank_code: 1 }, { unique: true });

// Netbanking Bank Codes
db.createCollection("netbanking_bank_codes", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["bank_code", "bank_name"],
      properties: {
        _id: { bsonType: "objectId" },
        bank_code: { bsonType: "string" },
        bank_name: { bsonType: "string" },
        is_active: { bsonType: "bool", default: true },
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.netbanking_bank_codes.createIndex({ bank_code: 1 }, { unique: true });

// ============================================================================
// 15. SYSTEM CONFIGURATION
// ============================================================================

db.createCollection("system_config", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["config_key", "config_value"],
      properties: {
        _id: { bsonType: "objectId" },
        config_key: { bsonType: "string" },
        config_value: { bsonType: "string" },
        config_type: { enum: ["string", "number", "boolean", "json"] },
        description: { bsonType: "string" },
        is_active: { bsonType: "bool", default: true },
        created_at: { bsonType: "date" },
        updated_at: { bsonType: "date" }
      }
    }
  }
});

db.system_config.createIndex({ config_key: 1 }, { unique: true });

// Insert default configurations
db.system_config.insertMany([
  {
    config_key: "bse_api_base_url",
    config_value: "https://bsestarmf.in/StarMFWebService/",
    config_type: "string",
    description: "BSE StAR MF API Base URL",
    is_active: true,
    created_at: new Date()
  },
  {
    config_key: "payment_timeout_minutes",
    config_value: "15",
    config_type: "number",
    description: "Payment timeout in minutes",
    is_active: true,
    created_at: new Date()
  },
  {
    config_key: "order_status_sync_interval_minutes",
    config_value: "5",
    config_type: "number",
    description: "Order status sync interval",
    is_active: true,
    created_at: new Date()
  },
  {
    config_key: "scheme_sync_daily_time",
    config_value: "00:00",
    config_type: "string",
    description: "Daily scheme sync time (HH:MM)",
    is_active: true,
    created_at: new Date()
  }
]);

// ============================================================================
// 16. AUDIT TRAIL
// ============================================================================

db.createCollection("audit_trail", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["action", "entity_type", "entity_id"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        action: { 
          enum: ["CREATE", "UPDATE", "DELETE", "VIEW", "EXPORT", "APPROVE", "REJECT"] 
        },
        entity_type: { 
          enum: ["USER", "ORDER", "PAYMENT", "MANDATE", "KYC", "HOLDING", "REPORT"] 
        },
        entity_id: { bsonType: "string" },
        
        old_value: { bsonType: "object" },
        new_value: { bsonType: "object" },
        
        ip_address: { bsonType: "string" },
        user_agent: { bsonType: "string" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.audit_trail.createIndex({ entity_type: 1, entity_id: 1, created_at: -1 });
db.audit_trail.createIndex({ user_id: 1, created_at: -1 });
db.audit_trail.createIndex({ created_at: -1 });

// ============================================================================
// 17. NOTIFICATIONS
// ============================================================================

db.createCollection("notifications", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "notification_type", "channel"],
      properties: {
        _id: { bsonType: "objectId" },
        user_id: { bsonType: "objectId" },
        
        notification_type: { 
          enum: ["ORDER_PLACED", "ORDER_EXECUTED", "PAYMENT_SUCCESS", "PAYMENT_FAILED", 
                 "KYC_VERIFIED", "MANDATE_REGISTERED", "SIP_EXECUTED", "REDEMPTION_PROCESSED"] 
        },
        
        channel: { enum: ["EMAIL", "SMS", "PUSH", "IN_APP"] },
        
        subject: { bsonType: "string" },
        message: { bsonType: "string" },
        template_id: { bsonType: "string" },
        
        metadata: { bsonType: "object" },
        
        status: { enum: ["pending", "sent", "failed", "bounced"], default: "pending" },
        
        sent_at: { bsonType: "date" },
        read_at: { bsonType: "date" },
        
        created_at: { bsonType: "date" }
      }
    }
  }
});

db.notifications.createIndex({ user_id: 1, created_at: -1 });
db.notifications.createIndex({ status: 1, created_at: 1 });

// ============================================================================
// SUMMARY STATISTICS
// ============================================================================

print("\n=================================================================");
print("BSE StAR MF MongoDB Schema Created Successfully!");
print("=================================================================\n");

print("Total Collections Created: 30+");
print("\nKey Collections:");
print("1. Users & Authentication");
print("2. KYC, CKYC & FATCA");
print("3. UCC Mappings");
print("4. Mutual Fund Schemes & NAV History");
print("5. Orders (Purchase, Redemption, SIP, XSIP, Switch, STP, SWP)");
print("6. Mandates (NACH, e-NACH, Aadhaar OTP)");
print("7. Payments & Payment Webhooks");
print("8. Cheque Transactions");
print("9. Holdings & Transaction History");
print("10. Reports & Statements");
print("11. SIP Advanced Features");
print("12. BSE Session Management");
print("13. Error Logs & API Logs");
print("14. Bank Codes Master Data");
print("15. System Configuration");
print("16. Audit Trail");
print("17. Notifications");

print("\n=================================================================");
print("Next Steps:");
print("1. Review and customize schema based on your specific requirements");
print("2. Set up MongoDB Atlas or local MongoDB instance");
print("3. Run this script using: mongo < mongodb_schema_bse_starmf.js");
print("4. Configure indexes for performance optimization");
print("5. Set up backup and monitoring");
print("=================================================================\n");

