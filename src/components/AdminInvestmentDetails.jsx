import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { message, Modal, Popconfirm, Popover, Select, Tag } from "antd";
import {
  ArrowLeft,
  Coins,
  Pencil,
  RotateCcw,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { HiOutlineArchiveBoxArrowDown } from "react-icons/hi2";
import { FaRegEdit } from "react-icons/fa";

import {
  fetchInvestmentById,
  fetchAllUsers,
  addInvestorToPool,
  distributeInvestmentProfits,
  adminSetWithdrawalAmount,
  removeInvestorFromPool,
  archiveInvestmentPackage,
  editInvestment,
  updateInvestorAmount,
  resetCompletedInvestment,
} from "../api/investmentApi";
import { Link } from "react-router-dom";
import {
  formatCurrencyInput,
  sanitizeCurrencyInput,
} from "../utils/currencyInput";

const AdminInvestmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [investmentDetails, setInvestmentDetails] = useState(null);

  const [inputProfitAmount, setInputProfitAmount] = useState("");
  const [companyPercent, setCompanyPercent] = useState("");
  const [investorPercent, setInvestorPercent] = useState("");
  const [systemMaintenancePercent, setSystemMaintenancePercent] = useState("");
  const [distribute, setDistribute] = useState(false);

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const [targetUserId, setTargetUserId] = useState(undefined);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedSource, setSelectedSource] = useState("capital");

  // The user's investment/allocation from which funds will be reinvested
  const [sourceAllocationIds, setSourceAllocationIds] = useState([]);
  const [sourceAllocationAmounts, setSourceAllocationAmounts] = useState({});
  const [walletBalance, setWalletBalance] = useState(0);

  const [newInvestorAmount, setNewInvestorAmount] = useState("");
  const [freshCapitalAmount, setFreshCapitalAmount] = useState("");
  const [allocate, setAllocate] = useState(false);

  const [addWithdrawable, setAddWithdrawable] = useState(null);
  const [withdrawableLimit, setWithdrawableLimit] = useState("");
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [limitLoading, setLimitLoading] = useState(false);
  const [isEditPackageOpen, setIsEditPackageOpen] = useState(false);
  const [packageTitle, setPackageTitle] = useState("");
  const [packageTarget, setPackageTarget] = useState("");
  const [packageImage, setPackageImage] = useState(null);
  const [packageSaving, setPackageSaving] = useState(false);
  const [editingAllocation, setEditingAllocation] = useState(null);
  const [editedPrincipal, setEditedPrincipal] = useState("");
  const [editedSourceAmounts, setEditedSourceAmounts] = useState([]);
  const [principalSaving, setPrincipalSaving] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetPopoverOpen, setResetPopoverOpen] = useState(false);
  const [resettingInvestment, setResettingInvestment] = useState(false);

  const totalEligibleForWithdrawal = Number(
    addWithdrawable?.totalInvestment ?? addWithdrawable?.totalValue ?? 0,
  );
  const currentGrantedLimit = Number(addWithdrawable?.withdrawableLimit || 0);
  const remainingLimitCapacity = Math.max(
    0,
    totalEligibleForWithdrawal - currentGrantedLimit,
  );

  const addMoney = async () => {
    if (!addWithdrawable?.allocationId) {
      message.error("Allocation was not found.");
      return;
    }

    const amount = Number(withdrawableLimit);

    if (!amount || amount < 0) {
      message.warning("Enter a valid withdrawable amount.");
      return;
    }

    if (amount > remainingLimitCapacity) {
      message.warning(
        `Only ${formatCurrency(remainingLimitCapacity)} remains available to add to this withdrawal limit.`,
      );
      return;
    }

    const payload = {
      allocationId: addWithdrawable.allocationId,
      withdrawableLimit: amount,
    };

    try {
      setLimitLoading(true);

      await adminSetWithdrawalAmount(payload);

      message.success("Withdrawable limit updated.");
      setIsLimitModalOpen(false);
      setAddWithdrawable(null);
      setWithdrawableLimit("");

      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      console.error("Failed to update limit:", error);
      message.error(
        error?.response?.data?.message || "Failed to update withdrawal limit.",
      );
    } finally {
      setLimitLoading(false);
    }
  };

  const formatCurrency = (amount = 0) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "green";
      case "pending":
        return "orange";
      case "paused":
        return "volcano";
      case "completed":
        return "blue";
      default:
        return "default";
    }
  };

  const loadInvestmentDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetchInvestmentById(id);
      setInvestmentDetails(response);
      console.log(response);
    } catch (error) {
      console.error("Error fetching investment details:", error);
      message.error("Unable to load investment details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadPlatformUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const data = await fetchAllUsers();
      setUsers((data?.users || []).filter((user) => user?.role !== "admin"));
    } catch (error) {
      console.error("Failed to fetch users:", error);
      message.error("Unable to load platform users.");
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (id) {
      loadInvestmentDetails();
    }
  }, [id, loadInvestmentDetails]);

  useEffect(() => {
    loadPlatformUsers();
  }, [loadPlatformUsers]);

  // const handleSourceChange = (source) => {
  //   setSelectedSource(source);
  //   setSourceAllocationIds([]);
  //   setWalletBalance(0);
  //   setNewInvestorAmount("");
  // };

  // const handleSourceAllocationSelect = (allocationId) => {
  //   setSourceAllocationId(allocationId);

  //   const allocation = selectedUser?.allocations?.find(
  //     (item) => String(item._id || item.id) === String(allocationId),
  //   );

  //   const availableAmount = Number(allocation?.remainingWithdrawable || 0);

  //   setWalletBalance(availableAmount);

  //   // Automatically prefill amount with the allocation's withdrawable amount.
  //   setNewInvestorAmount(String(availableAmount));
  // };

  // const handleAmountChange = (event) => {
  //   const value = event.target.value;
  //   const numericValue = Number(value);

  //   if (selectedSource === "profit" && numericValue > walletBalance) {
  //     message.warning(
  //       `Maximum reinvestment amount is ${formatCurrency(walletBalance)}`,
  //     );
  //     setNewInvestorAmount(String(walletBalance));
  //     return;
  //   }

  //   setNewInvestorAmount(value);
  // };

  const handleUserSelect = (userId) => {
    const user = users.find(
      (item) => String(item._id || item.id) === String(userId),
    );

    setTargetUserId(userId);
    setSelectedUser(user || null);

    setSourceAllocationIds([]);
    setSourceAllocationAmounts({});
    setWalletBalance(0);
    setNewInvestorAmount("");
    setFreshCapitalAmount("");
  };

  const handleSourceChange = (source) => {
    setSelectedSource(source);

    setSourceAllocationIds([]);
    setSourceAllocationAmounts({});
    setWalletBalance(0);
    setNewInvestorAmount("");
    setFreshCapitalAmount("");
  };

  const getAvailableBalance = (allocation) =>
    Number(
      allocation?.availableBalance ??
        allocation?.availableToWithdraw ??
        allocation?.remainingWithdrawable ??
        0,
    );

  const formatAmountInput = (value) =>
    value === "" || value === null || value === undefined
      ? ""
      : new Intl.NumberFormat("en-NG", {
          maximumFractionDigits: 0,
        }).format(Number(value) || 0);

  const parseAmountInput = (value) =>
    String(value ?? "").replace(/[^0-9]/g, "");

  const getSelectedAllocations = (ids = sourceAllocationIds) => {
    return (selectedUser?.allocations || []).filter((allocation) => {
      const allocationId = String(
        allocation.allocationId || allocation._id || allocation.id,
      );

      return ids.includes(allocationId);
    });
  };

  const getTotalOriginalSelectedBalance = (ids = sourceAllocationIds) => {
    return getSelectedAllocations(ids).reduce((total, allocation) => {
      return total + getAvailableBalance(allocation);
    }, 0);
  };

  const selectedReinvestmentAmount = sourceAllocationIds.reduce(
    (total, allocationId) => total + Number(sourceAllocationAmounts[allocationId] || 0),
    0,
  );
  const currentFreshCapitalAmount = selectedSource === "capital"
    ? Number(newInvestorAmount || 0)
    : selectedSource === "mixed"
      ? Number(freshCapitalAmount || 0)
      : 0;
  const totalAllocationAmount = selectedReinvestmentAmount + currentFreshCapitalAmount;

  const handleSourceAllocationSelect = (allocationIds) => {
    const ids = Array.isArray(allocationIds) ? allocationIds.map(String) : [];

    const allocations = getSelectedAllocations(ids);
    const nextAmounts = {};

    allocations.forEach((allocation) => {
      const allocationId = String(
        allocation.allocationId || allocation._id || allocation.id,
      );

      // This field means: amount to reinvest from this investment.
      // Start at zero. The admin enters the amount to take from each
      // investment. The original balance remains the maximum allowed.
      nextAmounts[allocationId] = 0;
    });

    const totalToReinvest = 0;
    const originalTotal = getTotalOriginalSelectedBalance(ids);
    const remainingAvailableBalance = originalTotal;

    setSourceAllocationIds(ids);
    setSourceAllocationAmounts(nextAmounts);
    setNewInvestorAmount(String(totalToReinvest));
    setWalletBalance(remainingAvailableBalance);
  };

  const handleSourceAllocationAmountChange = (allocation, rawValue) => {
    const allocationId = String(
      allocation.allocationId || allocation._id || allocation.id,
    );

    const originalMaximum = getAvailableBalance(allocation);
    const cleanedValue = parseAmountInput(rawValue);
    const value = cleanedValue === "" ? "" : Number(cleanedValue);

    if (value !== "" && value > originalMaximum) {
      message.warning(
        `Cannot exceed ${formatCurrency(originalMaximum)} for this investment.`,
      );
      return;
    }

    // Do not compare against the previous keystroke. Doing that breaks
    // normal editing because typing 300000 happens one character at a time
    // and the temporary value can be smaller than the final value.
    // The only real restriction is that the entered amount cannot exceed
    // this investment's original available balance.

    const nextAmounts = {
      ...sourceAllocationAmounts,
      [allocationId]: value,
    };

    const totalToReinvest = sourceAllocationIds.reduce((total, id) => {
      return total + Number(nextAmounts[id] || 0);
    }, 0);

    const originalTotal = getTotalOriginalSelectedBalance();
    const remainingAvailableBalance = Math.max(
      0,
      originalTotal - totalToReinvest,
    );

    setSourceAllocationAmounts(nextAmounts);
    setNewInvestorAmount(String(totalToReinvest));
    setWalletBalance(remainingAvailableBalance);
  };

  const handleAmountChange = (event) => {
    const value = event.target.value;
    const amount = Number(parseAmountInput(value));

    if (selectedSource === "profit" && amount > walletBalance) {
      message.warning(
        `Only ${formatCurrency(walletBalance)} is available for reinvestment.`,
      );

      setNewInvestorAmount(String(walletBalance));
      return;
    }

    setNewInvestorAmount(parseAmountInput(value));
  };

  const handleAddInvestor = async (event) => {
    event.preventDefault();

    const sourceContributions = sourceAllocationIds
      .map((allocationId) => ({
        allocationId,
        amount: Number(sourceAllocationAmounts[allocationId] || 0),
      }))
      .filter((item) => item.amount > 0);
    const sourceAmount = sourceContributions.reduce(
      (total, item) => total + item.amount,
      0,
    );
    const freshAmount = selectedSource === "capital"
      ? Number(newInvestorAmount || 0)
      : selectedSource === "mixed"
        ? Number(freshCapitalAmount || 0)
        : 0;
    const amount = sourceAmount + freshAmount;
    const investmentId = id;

    if (!investmentId) {
      message.error("Investment ID is missing.");
      return;
    }

    if (!targetUserId) {
      message.warning("Please select a user.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      message.warning("Enter a valid investment amount.");
      return;
    }

    if (selectedSource === "profit" && sourceContributions.length === 0) {
      message.warning("Enter an amount from at least one source investment.");
      return;
    }

    const payload = {
      userId: targetUserId,
      amount,
      freshAmount,
      isReinvestment: sourceContributions.length > 0,
      sourceAllocationIds: sourceContributions.map((item) => item.allocationId),
      sourceAllocationAmounts: sourceContributions,
    };

    try {
      setAllocate(true);

      await addInvestorToPool(investmentId, payload);

      message.success(
        sourceContributions.length > 0 && freshAmount > 0
          ? "Mixed investment completed successfully."
          : sourceContributions.length > 0
            ? "Reinvestment completed successfully."
            : "Investor added successfully.",
      );

      setTargetUserId(undefined);
      setSelectedUser(null);
      setSelectedSource("capital");
      setSourceAllocationIds([]);
      setSourceAllocationAmounts({});
      setWalletBalance(0);
      setNewInvestorAmount("");
      setFreshCapitalAmount("");

      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      console.error("Allocation failed:", error);

      message.error(
        error?.response?.data?.message || "Investment allocation failed.",
      );
    } finally {
      setAllocate(false);
    }
  };

  const handleDistributeProfit = async (event) => {
    event.preventDefault();

    const poolId = investmentDetails?.investment?._id || id;

    try {
      setDistribute(true);

      const res = await distributeInvestmentProfits(poolId, {
        totalProfit: inputProfitAmount,
        companyShare: companyPercent,
        investorShare: investorPercent,
        systemMaintenanceShare: systemMaintenancePercent,
      });

      console.log(res);
      message.success("Profit distribution completed.");
      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      console.error(error);
      message.error(
        error.response?.data?.message || "Failed to distribute profit.",
      );
    } finally {
      setDistribute(false);
    }
  };

  const removeInvestor = async (investor) => {
    const investmentId = id;
    const allocationId = investor.allocationId || investor._id;

    if (!investmentId || !allocationId) {
      message.error("Investment or allocation ID is missing.");
      return;
    }

    try {
      await removeInvestorFromPool(investmentId, allocationId);

      message.success("Investor removed successfully.");

      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      console.error("Remove investor failed:", error);

      message.error(
        error?.response?.data?.message || "Failed to remove investor.",
      );
    }
  };

  const openPackageEditor = () => {
    setPackageTitle(investmentDetails?.investment?.title || "");
    setPackageTarget(String(investmentDetails?.investment?.targetAmount || ""));
    setPackageImage(null);
    setIsEditPackageOpen(true);
  };

  const savePackageChanges = async () => {
    if (
      !packageTitle.trim() ||
      !Number.isFinite(Number(packageTarget)) ||
      Number(packageTarget) <= 0
    ) {
      message.error("Enter a valid title and target amount.");
      return;
    }

    try {
      setPackageSaving(true);
      const formData = new FormData();
      formData.append("title", packageTitle.trim());
      formData.append("targetAmount", packageTarget);
      if (packageImage) formData.append("image", packageImage);
      await editInvestment(id, formData);
      message.success("Investment updated successfully.");
      setIsEditPackageOpen(false);
      await loadInvestmentDetails();
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Failed to update investment.",
      );
    } finally {
      setPackageSaving(false);
    }
  };

  const archivePackage = async () => {
    try {
      await archiveInvestmentPackage(id);
      message.success("Investment archived successfully.");
      await loadInvestmentDetails();
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Failed to archive investment.",
      );
    }
  };

  const resetInvestment = async () => {
    if (!resetPassword) {
      message.warning("Enter your administrator password.");
      return;
    }

    try {
      setResettingInvestment(true);
      const result = await resetCompletedInvestment(id, resetPassword);
      message.success(
        result?.message || "Completed investment reset successfully.",
      );
      setResetPassword("");
      setResetPopoverOpen(false);
      setInputProfitAmount("");
      setCompanyPercent("");
      setInvestorPercent("");
      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      message.error(
        error?.response?.data?.message ||
          "Failed to reset completed investment.",
      );
    } finally {
      setResettingInvestment(false);
    }
  };

  const openPrincipalEditor = (investor) => {
    const rows = investor.reinvestmentSources?.length
      ? investor.reinvestmentSources
      : investor.sourceAllocation
        ? [{ sourceAllocation: investor.sourceAllocation, originalAmount: investor.principal, amountStillReinvested: investor.principal, sourceInvestment: investor.sourceInvestment }]
        : [];
    const sourceReferences = Array.isArray(investor.sourceAllocations)
      ? investor.sourceAllocations
      : [];
    const sourceBreakdownMissing = rows.length === 0 && sourceReferences.length > 0;

    setEditingAllocation({ ...investor, sourceBreakdownMissing });
    setEditedSourceAmounts(rows.map((row) => ({ ...row, sourceAllocation: row.sourceAllocation?._id || row.sourceAllocation, amount: Number(row.amountStillReinvested ?? row.originalAmount ?? 0) })));
    setEditedPrincipal(String(investor.principal || ""));
  };

  const savePrincipal = async () => {
    const amount = Number(editedPrincipal);

    if (!Number.isFinite(amount) || amount <= 0) {
      message.error("Investment amount must be greater than zero.");
      return;
    }

    try {
      setPrincipalSaving(true);
      await updateInvestorAmount(id, editingAllocation.allocationId, amount, editedSourceAmounts.length ? editedSourceAmounts.map((row) => ({ sourceAllocation: row.sourceAllocation, amount: Number(row.amount) })) : undefined);
      message.success("Investor amount updated successfully.");
      setEditingAllocation(null);
      setEditedPrincipal("");
      await Promise.all([loadInvestmentDetails(), loadPlatformUsers()]);
    } catch (error) {
      message.error(
        error?.response?.data?.message || "Failed to update investor amount.",
      );
    } finally {
      setPrincipalSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-sm font-semibold text-slate-400">
        Loading investment details...
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <Link to="/dashboard/investment">
          <button className="inline-flex items-center gap-2 text-[#9CA3AF] hover:text-white text-sm font-semibold transition-colors cursor-pointer">
            <ArrowLeft size={16} />
            <span>Back to Packages</span>
          </button>
        </Link>

        <div className="flex items-center gap-3">
          {investmentDetails?.investment?.status === "completed" && (
            <Popover
              open={resetPopoverOpen}
              onOpenChange={(open) => {
                if (!resettingInvestment) setResetPopoverOpen(open);
                if (!open && !resettingInvestment) setResetPassword("");
              }}
              trigger="click"
              placement="bottomRight"
              content={
                <div className="w-72 space-y-3 p-1">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Reset completed investment?
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Profit will be reversed, but investors and principal will
                      remain. Financially used profit cannot be reset.
                    </p>
                  </div>
                  <input
                    type="password"
                    value={resetPassword}
                    onChange={(event) => setResetPassword(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") resetInvestment();
                    }}
                    disabled={resettingInvestment}
                    placeholder="Administrator password"
                    autoComplete="current-password"
                    className="w-full border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-red-500"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={resettingInvestment}
                      onClick={() => {
                        setResetPopoverOpen(false);
                        setResetPassword("");
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={resettingInvestment || !resetPassword}
                      onClick={resetInvestment}
                      className="bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {resettingInvestment ? "Resetting..." : "Confirm Reset"}
                    </button>
                  </div>
                </div>
              }
            >
              <button
                type="button"
                className="inline-flex items-center gap-1.5 border border-red-700/50 bg-red-950/30 px-3 py-2 text-xs font-bold uppercase tracking-wider text-red-300 hover:text-red-200"
              >
                <RotateCcw size={13} />
                Reset Investment
              </button>
            </Popover>
          )}

          <Popconfirm
            title="Archive Investment Package"
            description="Are you sure you want to archive this investment package?"
            okText="Yes, Archive"
            cancelText="Cancel"
            onConfirm={archivePackage}
          >
            <button className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 font-bold uppercase tracking-wider bg-rose-950/20 border border-rose-900/40 px-3 py-1 cursor-pointer">
              <HiOutlineArchiveBoxArrowDown size={13} />
              Archive Package
            </button>
          </Popconfirm>

          <button
            type="button"
            onClick={openPackageEditor}
            className="inline-flex items-center gap-1.5 text-xs text-blue-300 hover:text-blue-200 font-bold uppercase tracking-wider bg-blue-950/30 border border-blue-700/50 px-3 py-2 cursor-pointer"
          >
            <FaRegEdit size={13} />
            Edit Package
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="border border-slate-800 bg-[#1F2937] rounded-none overflow-hidden">
            <div className="h-56 w-full bg-[#090A0F] relative">
              <Tag
                color={getStatusColor(investmentDetails?.investment?.status)}
                className="absolute! top-2 right-2 px-3 py-1 font-semibold uppercase"
              >
                {investmentDetails?.investment?.status}
              </Tag>

              <img
                src={
                  investmentDetails?.investment?.image?.url ||
                  "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400&auto=format&fit=crop&q=60"
                }
                className="w-full h-full object-cover"
                alt={investmentDetails?.investment?.title || "Investment"}
              />
            </div>

            <div className="p-6">
              <h2 className="text-2xl font-bold text-white mt-1 capitalize">
                {investmentDetails?.investment?.title}
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800 pt-4 text-xs font-semibold">
                <div>
                  <span className="text-[#9CA3AF] block">Target Cap</span>
                  <span className="text-xl font-bold text-blue-400">
                    {formatCurrency(
                      investmentDetails?.investment?.targetAmount,
                    )}
                  </span>
                </div>

                <div>
                  <span className="text-[#9CA3AF] block">Current Capital</span>
                  <span className="text-xl font-bold text-[#34D399]">
                    {formatCurrency(
                      investmentDetails?.investment?.totalAllocated,
                    )}
                  </span>
                </div>

                <div>
                  <span className="text-[#9CA3AF] block">Members</span>
                  <span className="text-xl font-bold text-white">
                    {investmentDetails?.investors?.length || 0}
                  </span>
                </div>

                <div>
                  <span className="text-[#9CA3AF] block">System Maintenance Fee</span>
                  <span className="text-xl font-bold text-amber-300">
                    {formatCurrency(
                      investmentDetails?.investment?.systemMaintenanceAccumulated ??
                        investmentDetails?.investment?.systemMaintenanceProfit,
                    )}
                  </span>
                  <span className="mt-1 block text-[10px] font-medium text-slate-500">
                    {Number(investmentDetails?.investment?.systemMaintenancePercentage || 0) > 0
                      ? `${Number(investmentDetails.investment.systemMaintenancePercentage)}% of profit`
                      : "Accumulated system share"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="border border-slate-800 bg-[#1F2937] rounded-none">
            <div className="p-6 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white uppercase">
                Stakeholders Roster
              </h3>
            </div>

            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-[#090A0F]/50 text-[10px] font-bold uppercase text-[#9CA3AF] border-b border-slate-800">
              <div className="col-span-2">User</div>
              <div className="col-span-2 text-right">Principal</div>
              <div className="col-span-2 text-right">Profit</div>
              <div className="col-span-2 text-right">Total</div>
              <div className="col-span-2 text-right">Withdrawable</div>
              <div className="col-span-2 text-right">Action</div>
            </div>

            <div className="divide-y divide-slate-800">
              {investmentDetails?.investors?.map((investor, index) => (
                <div
                  key={investor.allocationId || index}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open full statement for ${investor.user?.name || "this investor"}`}
                  onClick={(event) => {
                    if (event.target.closest("button, a, input, select, [role='button']")) return;
                    const userId = investor.user?._id || investor.user?.id;
                    if (userId) navigate(`/dashboard/users/${userId}/investment/${id}`, {
                      state: {
                        returnTo: `/dashboard/investment/${id}`,
                        returnLabel: "Back to Investment",
                      },
                    });
                  }}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
                    event.preventDefault();
                    const userId = investor.user?._id || investor.user?.id;
                    if (userId) navigate(`/dashboard/users/${userId}/investment/${id}`, {
                      state: {
                        returnTo: `/dashboard/investment/${id}`,
                        returnLabel: "Back to Investment",
                      },
                    });
                  }}
                  className="grid grid-cols-12 gap-4 px-6 py-4 items-center cursor-pointer hover:bg-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34D399]"
                >
                  <div className="col-span-2 flex items-center gap-3">
                    {/* <div className="w-8 h-8 rounded-full bg-[#090A0F] text-[#34D399] flex items-center justify-center font-bold text-sm">
                      {investor.user?.name?.charAt(0) || "U"}
                    </div> */}

                    <div>
                      <p className="text-xs font-bold text-white">
                        {investor.user?.name || "Unknown"}
                      </p>
                      <p className="text-[10px] text-[#9CA3AF]">
                        {investor.user?.email || "No email"}
                      </p>
                    </div>
                  </div>

                  <div className="col-span-2 text-right text-xs font-mono font-bold text-white">
                    {formatCurrency(investor.principal)}
                  </div>

                  <div className="col-span-2 text-right text-xs font-mono font-bold text-[#34D399]">
                    {formatCurrency(investor.profitEarned)}
                  </div>

                  <div className="col-span-2 text-right text-xs font-mono font-bold text-blue-400">
                    {formatCurrency(investor.totalInvestment)}
                  </div>
                  <div className="col-span-2 text-right text-xs font-mono font-bold text-blue-400">
                    {formatCurrency(investor.withdrawableLimit || 0)}
                  </div>

                  <div className="col-span-2 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      {investmentDetails?.investment?.status ===
                        "completed" && (
                        <button
                          onClick={() => {
                            setAddWithdrawable(investor);
                            setWithdrawableLimit("");
                            setIsLimitModalOpen(true);
                          }}
                          className="text-[10px] text-amber-400 hover:text-amber-300 font-bold uppercase cursor-pointer"
                        >
                          Set Limit
                        </button>
                      )}
                      {investmentDetails?.investment?.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => openPrincipalEditor(investor)}
                          className="inline-flex items-center gap-1 !text-[10px] text-blue-300 hover:text-blue-200 font-bold uppercase cursor-pointer"
                        >
                          <Pencil size={12} /> Edit Amount
                        </button>
                      )}
                      {investmentDetails?.investment?.status === "pending" && (
                        <Popconfirm
                          title="Remove investor?"
                          description={
                            investor.sourceAllocation
                              ? "This was reinvested capital. The principal will return to its original withdrawable balance."
                              : "This was fresh capital. The allocation will be permanently removed."
                          }
                          okText="Yes, remove"
                          cancelText="Cancel"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => removeInvestor(investor)}
                        >
                          <button className="inline-flex items-center gap-1 !text-[10px] text-rose-400 hover:text-rose-300 font-bold uppercase cursor-pointer">
                            <UserMinus size={12} /> Remove
                          </button>
                        </Popconfirm>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="border border-slate-800 bg-[#1F2937] p-5 space-y-4 rounded-none">
            <div className="flex items-center gap-2 text-white">
              <Coins size={18} className="text-[#34D399]" />
              <h3 className="font-bold text-base">Distribute Pool Profit</h3>
            </div>

            <form
              onSubmit={handleDistributeProfit}
              className="space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-bold text-[#9CA3AF] block">
                  Total Profit Earned (₦)
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={formatCurrencyInput(inputProfitAmount)}
                  onChange={(event) =>
                    setInputProfitAmount(
                      sanitizeCurrencyInput(event.target.value),
                    )
                  }
                  disabled={
                    investmentDetails?.investment?.status === "completed"
                  }
                  placeholder="e.g. 1000000"
                  className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 font-semibold text-white focus:outline-none focus:border-[#3B82F6] disabled:opacity-40"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-[#9CA3AF] block">
                    Company %
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    disabled={
                      investmentDetails?.investment?.status === "completed"
                    }
                    value={companyPercent}
                    onChange={(event) => setCompanyPercent(event.target.value)}
                    className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 text-white focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-[#9CA3AF] block">
                    Investor %
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    disabled={
                      investmentDetails?.investment?.status === "completed"
                    }
                    value={investorPercent}
                    onChange={(event) => setInvestorPercent(event.target.value)}
                    className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 text-white focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-[#9CA3AF] block">
                    System Maintenance %
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    disabled={
                      investmentDetails?.investment?.status === "completed"
                    }
                    value={systemMaintenancePercent}
                    onChange={(event) =>
                      setSystemMaintenancePercent(event.target.value)
                    }
                    className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 text-white focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <p className="text-[11px] text-[#9CA3AF]">
                Company + Investor + System Maintenance must equal 100%.
              </p>

              <button
                type="submit"
                disabled={
                  distribute ||
                  investmentDetails?.investment?.status === "completed" ||
                  Number(companyPercent) +
                    Number(investorPercent) +
                    Number(systemMaintenancePercent) !== 100
                }
                className="w-full py-2.5 bg-[#3B82F6] hover:bg-blue-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-sm"
              >
                {distribute
                  ? "Processing..."
                  : "Execute Distribution Breakdown"}
              </button>
            </form>
          </div>

          <div className="border border-slate-800 bg-[#1F2937] p-5 space-y-4 rounded-none">
            <div className="flex items-center gap-2 text-white">
              <UserPlus size={18} className="text-[#34D399]" />
              <h3 className="font-bold text-base">Trade + Reinvestment</h3>
            </div>

            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Allocate fresh capital, reinvest from available profit, or combine both in this investment.
            </p>

            {/* <form onSubmit={handleAddInvestor} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-[#9CA3AF] block">
                  Select Platform Member
                </label>

                <Select
                  showSearch
                  loading={usersLoading}
                  placeholder="Search by name or email..."
                  optionFilterProp="label"
                  value={targetUserId}
                  onChange={handleUserSelect}
                  disabled={
                    investmentDetails?.investment?.status === "completed"
                  }
                  className="w-full h-9 rounded-none"
                  options={users.map((user) => ({
                    value: user._id || user.id,
                    label: `${user.name} (${user.email})`,
                  }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-1 bg-[#090A0F] p-0.5">
                <button
                  type="button"
                  onClick={() => handleSourceChange("capital")}
                  className={`py-1.5 text-[10px] font-bold transition-all ${
                    selectedSource === "capital"
                      ? "bg-slate-800 text-white"
                      : "text-[#9CA3AF]"
                  }`}
                >
                  FRESH CAPITAL
                </button>

                <button
                  type="button"
                  onClick={() => handleSourceChange("profit")}
                  className={`py-1.5 text-[10px] font-bold transition-all ${
                    selectedSource === "profit"
                      ? "bg-[#34D399] text-[#090A0F]"
                      : "text-[#9CA3AF]"
                  }`}
                >
                  WITHDRAWABLE BALANCE
                </button>
              </div>

              {selectedSource === "profit" && (
                <>
                  <div className="space-y-1.5">
                    <label className="font-bold text-[#9CA3AF] block">
                      Select Source Investment
                    </label>

                    <Select
                      placeholder={
                        selectedUser
                          ? "Choose investment to reinvest from"
                          : "Select a user first"
                      }
                      mode="multiple"
                      value={sourceAllocationIds}
                      onChange={handleSourceAllocationSelect}
                      disabled={!selectedUser}
                      className="w-full h-9 rounded-none"
                      options={(selectedUser?.allocations || []).filter((allocation) => !allocation.isClosed && getAvailableBalance(allocation) > 0).map((allocation) => ({
                        value: allocation._id || allocation.id,
                        label: `${
                          allocation.investment?.title || "Unknown investment"
                        } — ${formatCurrency(
                          allocation.remainingWithdrawable,
                        )}`,
                      }))}
                    />
                  </div>

                  {selectedUser && (selectedUser?.allocations || []).filter((allocation) => !allocation.isClosed && getAvailableBalance(allocation) > 0).length === 0 && (
                    <p className="text-[11px] text-red-400">
                      This user has no withdrawable balance available for
                      reinvestment.
                    </p>
                  )}

                  <div className="flex justify-between items-center px-3 py-2 bg-[#090A0F] border border-[#34D399]/20">
                    <span className="text-[10px] text-[#9CA3AF] uppercase">
                      Available balance after reinvestment
                    </span>

                    <span className="text-sm font-mono font-bold text-[#34D399]">
                      {formatCurrency(walletBalance)}
                    </span>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="font-bold text-[#9CA3AF] block">
                  {selectedSource === "profit"
                    ? "Amount to Reinvest (₦)"
                    : "Injected Capital (₦)"}
                </label>

                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={
                    selectedSource === "profit"
                      ? formatAmountInput(newInvestorAmount)
                      : formatAmountInput(newInvestorAmount)
                  }
                  readOnly={selectedSource === "profit"}
                  onChange={
                    selectedSource === "profit"
                      ? undefined
                      : handleAmountChange
                  }
                  disabled={
                    investmentDetails?.investment?.status === "completed" ||
                    investmentDetails?.investment?.status === "archived" ||
                    (selectedSource === "profit" &&
                      (sourceAllocationIds.length === 0 || walletBalance <= 0))
                  }
                  placeholder={
                    selectedSource === "profit"
                      ? `Max ${formatCurrency(walletBalance)}`
                      : "e.g. 500000"
                  }
                  className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 font-semibold text-white focus:outline-none focus:border-[#34D399] disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <div className="mt-2 space-y-2">
                  {(selectedUser?.allocations || []).filter((allocation) =>
                    sourceAllocationIds.includes(String(allocation.allocationId || allocation._id || allocation.id))
                  ).map((allocation) => {
                    const allocationId = String(allocation.allocationId || allocation._id || allocation.id);
                    const maximum = getAvailableBalance(allocation);
                    return (
                      <div key={allocationId} className="flex items-center gap-2 border border-slate-800 bg-[#090A0F] p-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-bold text-white">{allocation.investment?.title || "Source investment"}</p>
                          <p className="text-[10px] text-[#9CA3AF]">Max: {formatCurrency(maximum)}</p>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatAmountInput(
                            sourceAllocationAmounts[allocationId] ?? "",
                          )}
                          onChange={(event) =>
                            handleSourceAllocationAmountChange(
                              allocation,
                              event.target.value,
                            )
                          }
                          aria-label={`Amount from ${allocation.investment?.title || "source investment"}`}
                          className="w-36 rounded-none border border-slate-700 bg-[#11131A] px-2 py-1 text-right text-xs font-bold text-white"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  allocate ||
                  investmentDetails?.investment?.status === "completed" ||
                  investmentDetails?.investment?.status === "archived" ||
                  (selectedSource === "profit" && sourceAllocationIds.length === 0)
                }
                className="w-full py-2.5 bg-[#34D399] hover:bg-[#06D6A0] disabled:bg-slate-800 disabled:text-slate-500 text-[#090A0F] font-bold text-sm"
              >
                {allocate ? "Allocating..." : "Confirm Allocation"}
              </button>
            </form> */}

            <form onSubmit={handleAddInvestor} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-[#9CA3AF] block">
                  Select Platform Member
                </label>
                <Select
                  showSearch
                  loading={usersLoading}
                  placeholder="Search by name or email..."
                  optionFilterProp="label"
                  value={targetUserId}
                  onChange={handleUserSelect}
                  disabled={["completed", "archived", "running", "paused"].includes(investmentDetails?.investment?.status)}
                  className="w-full h-9 rounded-none"
                  options={users.map((user) => ({
                    value: user._id || user.id,
                    label: user.name + " (" + user.email + ")",
                  }))}
                />
              </div>

              <div className="grid grid-cols-3 gap-1 bg-[#090A0F] p-0.5">
                <button
                  type="button"
                  onClick={() => handleSourceChange("capital")}
                  className={selectedSource === "capital" ? "py-1.5 text-[10px] font-bold bg-slate-800 text-white" : "py-1.5 text-[10px] font-bold text-[#9CA3AF]"}
                >
                  FRESH CAPITAL
                </button>
                <button
                  type="button"
                  onClick={() => handleSourceChange("profit")}
                  className={selectedSource === "profit" ? "py-1.5 text-[10px] font-bold bg-[#34D399] text-[#090A0F]" : "py-1.5 text-[10px] font-bold text-[#9CA3AF]"}
                >
                  PROFIT ONLY
                </button>
                <button
                  type="button"
                  onClick={() => handleSourceChange("mixed")}
                  className={selectedSource === "mixed" ? "py-1.5 text-[10px] font-bold bg-indigo-400 text-[#090A0F]" : "py-1.5 text-[10px] font-bold text-[#9CA3AF]"}
                >
                  PROFIT + FRESH
                </button>
              </div>

              {selectedSource !== "capital" && (
                <>
                  <div className="space-y-1.5">
                    <label className="font-bold text-[#9CA3AF] block">
                      Select Source Investment
                    </label>
                    <Select
                      placeholder={selectedUser ? "Choose investment to reinvest from" : "Select a user first"}
                      disabled={!selectedUser}
                      mode="multiple"
                      value={sourceAllocationIds}
                      onChange={handleSourceAllocationSelect}
                      className="w-full h-9 rounded-none"
                      options={(selectedUser?.allocations || [])
                        .filter((allocation) => !allocation.isClosed && getAvailableBalance(allocation) > 0)
                        .map((allocation) => ({
                          value: allocation.allocationId || allocation._id || allocation.id,
                          label: (allocation.investment?.title || "Source investment") + " — " + formatCurrency(getAvailableBalance(allocation)),
                        }))}
                    />
                  </div>

                  <div className="flex items-center justify-between border border-[#34D399]/20 bg-[#090A0F] px-3 py-2">
                    <span className="text-[10px] uppercase text-[#9CA3AF]">
                      Balance left in selected investments
                    </span>
                    <span className="font-mono text-sm font-bold text-[#34D399]">
                      {formatCurrency(walletBalance)}
                    </span>
                  </div>
                </>
              )}

              {(selectedSource === "capital" || selectedSource === "mixed") && (
                <div className="space-y-1.5">
                  <label className="font-bold text-[#9CA3AF] block">
                    {selectedSource === "mixed" ? "Fresh Capital to Add (₦)" : "Fresh Investment Amount (₦)"}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required={selectedSource === "capital"}
                    value={formatAmountInput(selectedSource === "mixed" ? freshCapitalAmount : newInvestorAmount)}
                    onChange={(event) => {
                      if (selectedSource === "mixed") {
                        setFreshCapitalAmount(parseAmountInput(event.target.value));
                      } else {
                        handleAmountChange(event);
                      }
                    }}
                    placeholder="e.g. 500000"
                    className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 font-semibold text-white focus:outline-none focus:border-[#34D399]"
                  />
                </div>
              )}

              {selectedSource !== "capital" && (
                <div className="space-y-1.5">
                  <label className="font-bold text-[#9CA3AF] block">
                    Amount from Available Balance (₦)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={formatAmountInput(newInvestorAmount)}
                    placeholder="Enter amounts for selected source investments"
                    className="w-full px-3 py-2 bg-[#090A0F] border border-slate-800 font-semibold text-white"
                  />
                  <div className="space-y-2">
                    {(selectedUser?.allocations || [])
                      .filter((allocation) =>
                        sourceAllocationIds.includes(String(allocation.allocationId || allocation._id || allocation.id))
                      )
                      .map((allocation) => {
                        const allocationId = String(allocation.allocationId || allocation._id || allocation.id);
                        const maximum = getAvailableBalance(allocation);
                        return (
                          <div key={allocationId} className="flex items-center gap-2 border border-slate-800 bg-[#090A0F] p-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px] font-bold text-white">{allocation.investment?.title || "Source investment"}</p>
                              <p className="text-[10px] text-[#9CA3AF]">Max: {formatCurrency(maximum)}</p>
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatAmountInput(sourceAllocationAmounts[allocationId] ?? "")}
                              onChange={(event) => handleSourceAllocationAmountChange(allocation, event.target.value)}
                              aria-label={"Amount from " + (allocation.investment?.title || "source investment")}
                              className="w-36 rounded-none border border-slate-700 bg-[#11131A] px-2 py-1 text-right text-xs font-bold text-white"
                            />
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border border-slate-700 bg-[#090A0F] px-3 py-2">
                <span className="text-[10px] uppercase text-[#9CA3AF]">Total investment amount</span>
                <span className="font-mono text-sm font-bold text-white">{formatCurrency(totalAllocationAmount)}</span>
              </div>

              <button
                type="submit"
                disabled={
                  allocate ||
                  !targetUserId ||
                  totalAllocationAmount <= 0 ||
                  ["completed", "archived", "running", "paused"].includes(investmentDetails?.investment?.status)
                }
                className="w-full py-2.5 bg-[#34D399] hover:bg-[#06D6A0] disabled:bg-slate-800 disabled:text-slate-500 text-[#090A0F] font-bold text-sm"
              >
                {allocate
                  ? "Processing..."
                  : selectedSource === "profit"
                    ? "Confirm Reinvestment"
                    : selectedSource === "mixed"
                      ? "Confirm Mixed Investment"
                      : "Confirm Investment"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {isLimitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-sm bg-[#1F2937] border border-slate-700 p-6 text-white shadow-2xl">
            <h3 className="font-bold">Set Withdrawable Limit</h3>

            <p className="mt-1 text-xs text-[#9CA3AF]">
              {addWithdrawable?.user?.name || "Investor"}
            </p>

            {/* <p className="mt-3 text-xs text-[#9CA3AF]">
              Maximum available:{" "}
              <span className="font-bold text-[#34D399]">
                {formatCurrency(
                  Math.max(
                    0,
                    Number(addWithdrawable?.profitEarned || 0) -
                      Number(addWithdrawable?.profitWithdrawn || 0),
                  ),
                )}
              </span>
            </p> */}

            <input
              type="text"
              inputMode="decimal"
              value={formatCurrencyInput(withdrawableLimit)}
              placeholder={`Maximum ${formatCurrency(remainingLimitCapacity)}`}
              onChange={(event) =>
                setWithdrawableLimit(sanitizeCurrencyInput(event.target.value))
              }
              className="w-full mt-3 px-3 py-2 bg-[#090A0F] border border-slate-700 text-white focus:outline-none focus:border-[#34D399]"
            />

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <p className="text-[#9CA3AF]">
                Limit already granted:{" "}
                <span className="font-bold text-white">
                  {formatCurrency(currentGrantedLimit)}
                </span>
              </p>
              <p className="text-[#9CA3AF] text-right">
                Remaining available:{" "}
                <span className="font-bold text-[#34D399]">
                  {formatCurrency(remainingLimitCapacity)}
                </span>
              </p>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  setIsLimitModalOpen(false);
                  setAddWithdrawable(null);
                  setWithdrawableLimit("");
                }}
                disabled={limitLoading || remainingLimitCapacity <= 0}
                className="px-4 py-2 text-xs font-bold bg-slate-700 hover:bg-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={addMoney}
                disabled={limitLoading}
                className="px-4 py-2 text-xs bg-[#34D399] hover:bg-[#06D6A0] disabled:opacity-50 text-[#090A0F] font-bold"
              >
                {limitLoading ? "Updating..." : "Update Limit"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        title="Edit Investment"
        open={isEditPackageOpen}
        onCancel={() => setIsEditPackageOpen(false)}
        onOk={savePackageChanges}
        confirmLoading={packageSaving}
        okText="Save Changes"
      >
        <div className="space-y-4 pt-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Investment title</span>
            <input
              type="text"
              required
              value={packageTitle}
              onChange={(event) => setPackageTitle(event.target.value)}
              className="w-full border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold">
              Replace image (optional)
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(event) =>
                setPackageImage(event.target.files?.[0] || null)
              }
              className="w-full border border-slate-300 px-3 py-2 text-xs"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Target amount</span>
            <input
              type="number"
              min="1"
              required
              value={packageTarget}
              onChange={(event) => setPackageTarget(event.target.value)}
              className="w-full border border-slate-300 px-3 py-2"
            />
          </label>
        </div>
      </Modal>

      <Modal
        title={`Edit ${editingAllocation?.user?.name || "Investor"} Amount`}
        open={Boolean(editingAllocation)}
        onCancel={() => {
          setEditingAllocation(null);
          setEditedPrincipal("");
          setEditedSourceAmounts([]);
        }}
        onOk={savePrincipal}
        okButtonProps={{ disabled: Boolean(editingAllocation?.sourceBreakdownMissing) }}
        confirmLoading={principalSaving}
        okText="Update Amount"
      >
        <div className="space-y-3 pt-3">
          <p className="text-xs text-slate-500">
            {editedSourceAmounts.length > 0
              ? "This allocation came from another investment’s withdrawable balance. Any decrease returns there; any increase is deducted from the same source."
              : editingAllocation?.sourceBreakdownMissing
                ? "This allocation has source history but no amount breakdown. Review its funding details before editing."
                : "This allocation uses fresh capital. Reducing it removes the difference; increasing it adds fresh capital."}
          </p>
          {editedSourceAmounts.length > 0 && (
            <div className="space-y-3 rounded border border-slate-200 p-3">
              <p className="text-xs font-bold uppercase">Source investments</p>
              {editedSourceAmounts.map((row, index) => (
                <div key={String(row.sourceAllocation)} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{row.sourceInvestment?.title || row.sourceAllocation?.investment?.title || `Source investment ${index + 1}`}</span>
                    <span>Original: {formatCurrency(row.originalAmount)}</span>
                  </div>
                  <input type="number" min="0" value={row.amount} onChange={(event) => {
                    const next = editedSourceAmounts.map((item, i) => i === index ? { ...item, amount: event.target.value } : item);
                    setEditedSourceAmounts(next);
                    setEditedPrincipal(String(next.reduce((sum, item) => sum + Number(item.amount || 0), 0)));
                  }} className="w-full border border-slate-300 px-3 py-2" />
                </div>
              ))}
              <div className="text-right text-xs font-bold">Source total: {formatCurrency(editedSourceAmounts.reduce((sum, row) => sum + Number(row.amount || 0), 0))}</div>
            </div>
          )}
          <input type="number" min="1" value={editedPrincipal} readOnly={editedSourceAmounts.length > 0} onChange={(event) => setEditedPrincipal(event.target.value)} className="w-full border border-slate-300 px-3 py-2" />
        </div>
      </Modal>
    </motion.div>
  );
};

export default AdminInvestmentDetails;
