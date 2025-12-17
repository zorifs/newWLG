import { TreeItem } from "@mui/lab";
import { Checkbox, FormControlLabel } from "@mui/material";
import { getAllChildrenIds } from "../utils/helper";

const CheckboxTreeItem = ({
  item,
  checkedIds = [],
  onCheck,
  getParentsAndGrandParents,
  getAllChildrenFormParentId,
}) => {
  const allChildren = getAllChildrenIds(item);

  const isAllChildrenChecked =
    allChildren && allChildren.length > 0
      ? allChildren.some((childId) => checkedIds.includes(childId))
      : false;

  const isChecked = checkedIds?.includes(item.id) || isAllChildrenChecked;

  const handleCheck = () => {
    let newCheckedIds;

    if (isChecked) {
      newCheckedIds = checkedIds.filter(
        (id) => id !== item.id && !allChildren.includes(id)
      );
    } else {
      newCheckedIds = [...new Set([...checkedIds, item.id, ...allChildren])];
    }

    if (isChecked && item.parent) {
      const grandParentItem = getParentsAndGrandParents(item);
      const allChildren = getAllChildrenFormParentId(item.parent.id);
      const isAllChildrenUnChecked =
        allChildren && allChildren.length > 0
          ? allChildren.every(({ id }) => !newCheckedIds.includes(id))
          : false;
      if (grandParentItem?.length > 0 && isAllChildrenUnChecked) {
        newCheckedIds = newCheckedIds.filter(
          (id) => !grandParentItem.includes(id)
        );
      }
    }
    if (!isChecked && item.parent) {
      const grandParentItem = getParentsAndGrandParents(item);
      if (grandParentItem?.length > 0) {
        newCheckedIds = [
          ...new Set([...newCheckedIds, ...grandParentItem, ...allChildren]),
        ];
      }
    }

    onCheck(newCheckedIds);
  };

  return (
    <TreeItem
      nodeId={item.id.toString()}
      label={
        <FormControlLabel
          control={<Checkbox checked={isChecked} onChange={handleCheck} />}
          label={item.label}
        />
      }
    >
      {item.children &&
        item.children.map((childItem) => (
          <CheckboxTreeItem
            key={childItem.id}
            item={childItem}
            checkedIds={checkedIds}
            onCheck={onCheck}
            getParentsAndGrandParents={getParentsAndGrandParents}
            getAllChildrenFormParentId={getAllChildrenFormParentId}
          />
        ))}
    </TreeItem>
  );
};

export default CheckboxTreeItem;
