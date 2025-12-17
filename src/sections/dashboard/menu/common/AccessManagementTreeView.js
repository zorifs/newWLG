import { ChevronRight, ExpandMore } from "@mui/icons-material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { Box } from "@mui/material";
import { TreeItem, TreeView } from "@mui/x-tree-view";
import React, { useMemo, useState } from "react";
import AddOrUpdateMenuModal from "./AddOrUpdateMenuModal";
import { ConfirmationDialog } from "../../../../components/dialog";
import useToaster from "../../../../hooks/useToaster";
import { axiosPost } from "../../../../services";
import { apiRouter } from "../../../../services/apis";

export default function AccessManagementTreeView({
  treeData,
  handleAfterEdit,
  handleAfterDelete,
  isRoleBasedMenu = false,
  deleteRoleBaseMenu,
  rawMenus = [],
}) {
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [isDocumentDeleting, setIsDocumentDeleting] = useState(false);
  const [isConfirmationDialogOpen, setIsConfirmationDialogOpen] =
    useState(false);
  const [deleteData, setDeleteData] = useState(null);

  const { toaster } = useToaster();

  const handleDeleteTreeData = (node) => {
    setDeleteData(node);
    setIsConfirmationDialogOpen(true);
  };

  const handleEditTreeData = (node, parent) => {
    const data = {
      id: node?.id,
      name: node?.label,
      parentName: parent?.label,
      parentId: parent?.id,
      isPage: node?.isPage,
    };
    setEditData(data);
    setIsUpdateModalOpen(true);
  };

  const onConfirmedDelete = async () => {
    if (!deleteData) return;
    if (isRoleBasedMenu) {
      await deleteRoleBaseMenu(deleteData);
      setDeleteData(null);
      setIsConfirmationDialogOpen(false);
      return;
    }
    try {
      const res = await axiosPost(
        `${apiRouter.DELETE_MENU}?name=${encodeURIComponent(deleteData.label)}`
      );
      setIsDocumentDeleting(false);

      if (res.status) {
        await handleAfterDelete(true);
        setDeleteData(null);
        setIsConfirmationDialogOpen(false);
        toaster("Menu deleted successfully", "success");
      } else {
        toaster("Something went wrong", "error");
      }
    } catch (error) {
      setIsDocumentDeleting(false);
      toaster("Something went wrong", "error");
    }
  };

  const TreeNode = ({ node, parent, handleEdit, handleDelete }) => {
    return (
      <TreeItem
        key={node.id}
        nodeId={node.id}
        label={
          <Box sx={{ display: "flex", alignItems: "center", p: 0, pr: 0 }}>
            {node.label}
            {!isRoleBasedMenu && (
              <EditIcon
                style={{ marginLeft: "8px", cursor: "pointer" }}
                onClick={() => {
                  handleEdit(node, parent);
                }}
              />
            )}
            <DeleteIcon
              style={{ marginLeft: "8px", cursor: "pointer" }}
              onClick={() => handleDelete(node)}
            />
          </Box>
        }
      >
        {node.children &&
          node.children.map((childNode) => (
            <TreeNode
              key={childNode.id}
              node={childNode}
              parent={node}
              handleEdit={handleEdit}
              handleDelete={handleDelete}
            />
          ))}
      </TreeItem>
    );
  };

  const renderUpdateModal = useMemo(
    () => (
      <AddOrUpdateMenuModal
        open={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        isEdit={!!editData}
        editData={editData}
        handleAfterAddOrEdit={handleAfterEdit}
        apiRoute={
          isRoleBasedMenu ? apiRouter.UPDATE_ROLE_MENUS : apiRouter.UPDATE_MENU
        }
        menus={rawMenus}
      />
    ),
    [isUpdateModalOpen, editData, rawMenus]
  );

  const renderConfirmDeleteDialog = useMemo(
    () => (
      <ConfirmationDialog
        isOpen={isConfirmationDialogOpen}
        onClose={() => setIsConfirmationDialogOpen(false)}
        displayText="Are you sure you want to delete this menu?"
        titleText="Confirmation"
        onConfirm={onConfirmedDelete}
        isDeleting={isDocumentDeleting}
      />
    ),
    [isConfirmationDialogOpen, isDocumentDeleting]
  );

  return (
    <>
      <TreeView
        defaultCollapseIcon={<ExpandMore />}
        defaultExpandIcon={<ChevronRight />}
        defaultEndIcon={<Box sx={{ ml: 1.2 }}></Box>}
        sx={{ flexGrow: 1, maxWidth: 400, overflowY: "auto" }}
      >
        {treeData.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            parent={null}
            handleEdit={handleEditTreeData}
            handleDelete={handleDeleteTreeData}
          />
        ))}
      </TreeView>
      {renderUpdateModal}
      {renderConfirmDeleteDialog}
    </>
  );
}
